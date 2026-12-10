import { useEffect, useState } from "react"
import ReceptService from "../../services/recepti/ReceptService"
import { Button, Card, Table } from "react-bootstrap"
import { Link, useNavigate, useSearchParams } from "react-router-dom"
import SastojakService from "../../services/sastojci/SastojakService"
import { FaFilePdf } from "react-icons/fa"
import ReceptPDFGenerator from "../../components/ReceptPDFGenerator"
import JedinicaMjereService from "../../services/jedinicaMjere/JedinicaMjereService"
import KategorijaService from "../../services/kategorije/KategorijaService"
import { useAuth } from "../../context/AuthContext"

const STOP_RIJECI = new Set(['i', 'te', 'ili', 'a', 's', 'sa', 'u', 'na'])


function rijeciIzTeksta(tekst) {
    return tekst.split(/[^\p{L}\p{N}]+/u).filter(Boolean)
}
function korijenRijeci(rijec) {
    let rezultat = rijec
        .toLocaleLowerCase('hr')
        .replace(/đ/g, 'd')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
    if (rezultat.length > 4 &&
        /[aeiou]$/.test(rezultat)
    ) {
        return rezultat.slice(0, -1)
    }
    return rezultat
}

export default function ReceptPregled() {
    const [recepti, setRecepti] = useState([])
    const [kategorije, setKategorije] = useState([])
    const navigate = useNavigate()
    const { jePrijavljen } = useAuth()
    const [searchParams] = useSearchParams()

    const [sviSastojci, setSviSastojci] = useState([])
    const [jediniceMjere, setJediniceMjere] = useState([])
    const [stranica, setStranica] = useState(1)
    const velicinaStranice = 10

    const prikaziGenerirane = searchParams.get('generirani') === 'true'

    const kategorija = searchParams.get('kategorija')
    const samoVegansko = searchParams.get('vegansko') === 'true'
    const trazi = (searchParams.get('trazi') || '')
        .trim()
        .toLocaleLowerCase('hr')

    useEffect(() => {
        ucitajKategorije()
        ucitajRecepti()
        ucitajSastojke()
        ucitajJediniceMjere()
    }, [])

    async function ucitajKategorije() {
        const odgovor = await KategorijaService.get()
        // console.table(odgovor.data)
        setKategorije(odgovor.data)
    }

    useEffect(() => {
        setStranica(1)
    }, [kategorija, samoVegansko, trazi, prikaziGenerirane])


    async function ucitajRecepti() {
        const odgovor = await ReceptService.get()
        // console.table(odgovor.data)
        setRecepti(odgovor.data)
    }

    async function ucitajSastojke() {
        try {
            const odgovor = await SastojakService.get()
            setSviSastojci(odgovor.data)
        } catch (greska) {
            console.error('Greška pri učitavanju sastojaka:', greska)
        }
    }
    async function ucitajJediniceMjere() {
        try {
            const odgovor = await JedinicaMjereService.get()
            setJediniceMjere(odgovor.data)
        } catch (greska) {
            console.error('Greška pri učitavanju jedinica mjere:', greska)
        }
    }

    async function obrisi(id) {
        if (!window.confirm('Sigurno obrisati?')) {
            return
        }
        await ReceptService.obrisi(id)
        ucitajRecepti()
    }

    async function generirajPDFZaRecept(recept) {
        const generiraj = ReceptPDFGenerator({ recept, sviSastojci, jediniceMjere, kategorije })
        await generiraj()
    }

    const rijeciPretrage = [...new Set(
        rijeciIzTeksta(trazi)
            .filter(r => !STOP_RIJECI.has(r))
            .map(korijenRijeci)
    )]
    function brojPodudaranja(recept) {
        const sastojciTekst = Array.isArray(recept.sastojci)
            ? recept.sastojci.map(stavka => {
                const podatakSastojka = sviSastojci.find(s => String(s.id) === String(stavka.sastojak))
                return podatakSastojka?.naziv || ''
            }).join(' ') : ''

        const tekstRecepta = [recept.naziv, recept.opis, sastojciTekst]
            .filter(Boolean)
            .join(' ')
        const rijeciRecepta = rijeciIzTeksta(tekstRecepta).map(korijenRijeci)

        return rijeciPretrage.filter(rijec =>
            rijeciRecepta.some(rr =>
                rr.startsWith(rijec) ||
                (rr.length >= 3 && rijec.startsWith(rr))
            )
        ).length
    }
    const imaPretragu = rijeciPretrage.length > 0

    const prikazaniRecepti = recepti
        .filter((recept) => {
            if (prikaziGenerirane && recept.generirano !== true) return false
            if (samoVegansko && recept.vegansko !== true) return false
            if (kategorija && String(recept.kategorija) !== String(kategorija)) return false
            return true
        })
        .map(recept => ({
            recept,
            podudaranja: imaPretragu ? brojPodudaranja(recept) : 0,
        }))
        .filter(x => !imaPretragu || x.podudaranja > 0)
        .sort((a, b) => b.podudaranja - a.podudaranja ||
            a.recept.naziv.localeCompare(b.recept.naziv, 'hr', { sensitivity: 'base' }))
        .map(x => x.recept)
    // Straničenje recepata
    const ukupnoStranica = Math.ceil(
        prikazaniRecepti.length / velicinaStranice
    )
    const receptiZaStranicu = prikazaniRecepti.slice(
        (stranica - 1) * velicinaStranice, stranica * velicinaStranice
    )

    function nazivKategorija(kategorijaId) {
        const kat = kategorije.find(k => String(k.id) === String(kategorijaId))
        return kat?.naziv || 'Nepoznata kategorija'
    }

    return (
        <>
            <div className="naslov-recepti my-2 px-3 py-2">
                <h2>{trazi ? 'Rezultati pretrage'
                    : prikaziGenerirane ? 'Generirani recepti' : 'Svi recepti'}</h2>
                {trazi ? (
                    <p className="mb-0">{prikazaniRecepti.length === 0
                        ? `Nažalost, s "${trazi}" nema pronađenih recepta`
                        : prikazaniRecepti.length === 1
                            ? `S "${trazi}" pronađen je 1 recept`
                            : `S "${trazi}" pronađeno je ${prikazaniRecepti.length} recepta`}</p>
                ) : (
                    <p className="mb-0">Pronađeno recepata: {prikazaniRecepti.length}</p>
                )}
            </div>

            <div className="d-none d-md-block">
                <div style={{ overflowX: 'auto', width: '100%' }}>
                    <Table hover striped className="table-recepti">
                        <thead>
                            <tr>
                                <th>Naziv</th>
                                <th>Kategorija</th>
                                <th>Vrijeme</th>
                                <th>Opis</th>
                                <th>Omiljen</th>
                                <th>Vegansko</th>
                                <th className="text-center">PDF</th>
                                {jePrijavljen && (<th className="text-end" style={{ width: '80px' }}>Akcija</th>)}
                            </tr>
                        </thead>
                        <tbody>
                            {receptiZaStranicu.map((recept) => (
                                <tr key={recept.id}
                                    onClick={() => navigate(`/recepti/${recept.id}/detalji`)}
                                    style={{ cursor: 'pointer' }}
                                >
                                    <td className="lead">
                                        <Link to={`/recepti/${recept.id}/detalji`}
                                            className="recept-naziv"
                                            style={{
                                                color: '#35483b',
                                                fontWeight: 'bold',
                                                textDecoration: 'none'
                                            }}
                                        >
                                            {recept.naziv}
                                        </Link>
                                    </td>

                                    <td>{nazivKategorija(recept.kategorija)}</td>
                                    <td>{recept.vrijeme} min</td>
                                    <td>{recept.opis}</td>
                                    <td>{recept.omiljen ? '❤️' : ''}</td>
                                    <td> {recept.vegansko ? '🌱' : ''} </td>
                                    {/* PDF — dostupan svima */}
                                    <td className="text-center align-middle">
                                        <FaFilePdf
                                            color="#c75b5b"
                                            size={30}
                                            style={{ cursor: 'pointer' }}
                                            title="Generiraj PDF"
                                            onClick={(e) => {
                                                e.stopPropagation()
                                                generirajPDFZaRecept(recept)
                                            }}
                                        />
                                    </td>

                                    {/* Akcije — samo prijavljeni korisnici */}
                                    {jePrijavljen && (
                                        <td className="text-end align-middle"
                                            style={{ whiteSpace: 'nowrap' }}>
                                            <Button className="btn-promijeni me-2"
                                                size="sm"
                                                onClick={(e) => {
                                                    e.stopPropagation()
                                                    navigate(`/recepti/${recept.id}`)
                                                }}>
                                                Promijeni
                                            </Button>
                                            {/* &nbsp;&nbsp; */}
                                            <Button variant="danger" size="sm" onClick={(e) => {
                                                e.stopPropagation()
                                                obrisi(recept.id)
                                            }}>
                                                Obriši
                                            </Button>
                                        </td>
                                    )}
                                </tr>
                            ))}

                            {prikazaniRecepti.length === 0 && (
                                <tr>
                                    <td colSpan={jePrijavljen ? 8 : 7} className="text-center">{trazi
                                        ? `Nema recepata za: ${trazi}`
                                        : prikaziGenerirane ? 'Nema generiranih recepata'
                                            : 'Nema recepata u ovoj kategoriji'}
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </Table>
                </div>
            </div>
            {/* KARTICE — mobilna verzija */}
            <div className="d-md-none">
                {receptiZaStranicu.map((recept) => (
                    <Card key={recept.id} className="mb-3 shadow-sm omiljeni-kartica"
                        onClick={() => navigate(`/recepti/${recept.id}/detalji`)}
                        role="link" tabIndex={0}
                        onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === " ") {
                                e.preventDefault()
                                navigate(`/recepti/${recept.id}/detalji`)
                            }
                        }}
                    >
                        <Card.Body>
                            <Card.Title className="d-flex align-items-center gap-2">
                                <Link to={`/recepti/${recept.id}/detalji`}
                                    className="recept-naziv"
                                    style={{
                                        color: '#35483b',
                                        textDecoration: 'none',
                                        fontWeight: 'bold'
                                    }}
                                >
                                    {recept.naziv}
                                </Link>

                                <FaFilePdf
                                    color="#cb72dd"
                                    style={{ cursor: 'pointer' }}
                                    title="Generiraj PDF"
                                    onClick={(e) => {
                                        e.stopPropagation()
                                        generirajPDFZaRecept(recept)
                                    }}
                                />
                            </Card.Title>

                            <Card.Subtitle className="mb-2 text-muted">
                                {nazivKategorija(recept.kategorija)} · {recept.vrijeme} min
                            </Card.Subtitle>

                            <Card.Text>
                                {recept.opis || 'Nema opisa recepta'}
                            </Card.Text>

                            <div className="mb-3 d-flex flex-wrap gap-2">
                                {recept.omiljen && <span>❤️ Omiljen</span>}
                                {recept.vegansko && <span>🌱 Vegansko</span>}
                            </div>
                            {jePrijavljen && (
                                <>
                                    <Button size="sm"
                                        className="btn-promijeni me-2 mb-2"
                                        onClick={(e) => {
                                            e.stopPropagation()
                                            navigate(`/recepti/${recept.id}`)
                                        }}
                                    >Promijeni</Button>

                                    <Button size="sm" variant="danger" className="mb-2"
                                        onClick={(e) => {
                                            e.stopPropagation()
                                            obrisi(recept.id)
                                        }}
                                    >Obriši</Button>
                                </>
                            )}
                        </Card.Body>
                    </Card>
                ))}
                {prikazaniRecepti.length === 0 && (
                    <p className="text-center my-4">
                        {trazi ? `Nema recepata za: ${trazi}` : prikaziGenerirane
                            ? 'Nema generiranih recepata' : 'Nema recepata u ovoj kategoriji'}
                    </p>
                )}
            </div>

            {/* PAGINACIJA */}
            {ukupnoStranica > 1 && (
                <div className="d-flex justify-content-center align-items-center flex-wrap gap-2 my-4">
                    <Button variant="outline-success" disabled={stranica === 1}
                        onClick={() => setStranica(stranica - 1)}>‹ Prethodna</Button>
                    {Array.from({ length: ukupnoStranica }, (_, i) => i + 1).map((broj) => (
                        <Button key={broj}
                            variant={stranica === broj ? "success" : "outline-success"}
                            onClick={() => setStranica(broj)}>{broj}</Button>
                    ))}
                    <Button variant="outline-success"
                        disabled={stranica === ukupnoStranica}
                        onClick={() => setStranica(stranica + 1)}>Sljedeća ›</Button>
                </div>
            )}

        </>
    )
}