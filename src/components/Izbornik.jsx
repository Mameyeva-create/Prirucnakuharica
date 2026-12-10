import Container from 'react-bootstrap/Container';
import Nav from 'react-bootstrap/Nav';
import Navbar from 'react-bootstrap/Navbar';
import NavDropdown from 'react-bootstrap/NavDropdown';
import { IME_APLIKACIJE, RouteNames, DATA_SOURCE } from '../constants';
import { useLocation, useNavigate } from 'react-router-dom';
import { BiBookAdd, BiHeart, BiHomeAlt, BiRestaurant, BiLogOut, BiUser, BiCog } from 'react-icons/bi';
import { useEffect, useState } from 'react';
import KategorijaService from '../services/kategorije/KategorijaService';
import { useAuth } from '../context/AuthContext';
import { GrServer } from 'react-icons/gr';
import ThemeSwitcher from './ThemeSwitcher';


export default function Izbornik() {

    const navigate = useNavigate()
    const location = useLocation()

    const { prijavljeniOperater, jePrijavljen, jeAdmin, odjava } = useAuth()
    const [kategorije, setKategorie] = useState([])
    const [prikaziKategorije, setPrikaziKategorije] = useState(false)
    const [receptiOtvoreni, setReceptiOtvoreni] = useState(false)

    useEffect(() => {
        ucitajKategorije()

        const handleFocus = () => {
            ucitajKategorije()
        }
        window.addEventListener('focus', handleFocus)
        return () => {
            window.removeEventListener('focus', handleFocus)
        }
    }, [location.pathname])

    function obradiOdjavu() {
        odjava()
        navigate(RouteNames.PRIJAVA)
    }

    async function ucitajKategorije() {
        try {
            const odgovor = await KategorijaService.get()
            setKategorie(odgovor.data)
        } catch (greska) {
            console.error('Greška pri učitavanju kategorija:', greska)
        }
    }

    return (
        <Navbar expand="xl" className="navbar-kuharica" variant='dark'>
            <Container fluid>
                <Navbar.Brand onClick={() => navigate(RouteNames.HOME)}
                    style={{ cursor: 'pointer' }}
                    className="d-flex align-items-center">
                    {DATA_SOURCE === 'firebase' && (
                        <GrServer title="Firebase" size={20} className="me-2" />
                    )}
                    <img
                        src='/slike/chef-hat.png'
                        alt='Chef hat'
                        width='40'
                        height='40'
                        className='me-2 chef-hat'
                    />
                    {IME_APLIKACIJE}
                </Navbar.Brand>
                <div className="d-flex align-items-center me-2">
                    <ThemeSwitcher />
                </div>
                <Navbar.Toggle aria-controls="basic-navbar-nav" />

                {/* Справа: все пункты меню */}
                <Navbar.Collapse id="basic-navbar-nav">
                    <Nav className="ms-lg-auto align-items-lg-center text-end">
                        <Nav.Link
                            onClick={() => { navigate(RouteNames.HOME) }} >
                            <BiHomeAlt color='#e9b88b' size={20} className='me-2' />
                            Početna</Nav.Link>

                        <NavDropdown title={
                            <>
                                <BiRestaurant color='#e9b88b' size={20} className='me-2' />
                                Recepti
                            </>
                        }
                            id="recepti-dropdown"
                            show={receptiOtvoreni}
                            onToggle={(isOpen) => setReceptiOtvoreni(isOpen)}
                            autoClose='outside'
                        >
                            <NavDropdown.Item
                                onClick={() => navigate(RouteNames.RECEPTI)}
                            >📖 Svi recepti</NavDropdown.Item>

                            <NavDropdown.Item
                                onClick={() => {
                                    if (prikaziKategorije) {
                                        setPrikaziKategorije(false)

                                        setReceptiOtvoreni(false)
                                        navigate(RouteNames.KATEGORIJE)
                                    } else { setPrikaziKategorije(true) }
                                }} >
                                📋 Sve kategorije  {prikaziKategorije ? '▵' : '▿'}
                            </NavDropdown.Item>
                            {prikaziKategorije && (
                                <>
                                    <NavDropdown.Divider />
                                    {kategorije.map((kategorija) => (
                                        <NavDropdown.Item key={kategorija.id}
                                            onClick={() => {
                                                setPrikaziKategorije(false)
                                                setReceptiOtvoreni(false)
                                                navigate(RouteNames.RECEPTI + '?kategorija='
                                                    + kategorija.id)
                                            }}
                                        >
                                            {kategorija.naziv === 'Doručak' && '🥪'}
                                            {kategorija.naziv === 'Ručak' && '🍲'}
                                            {kategorija.naziv === 'Večera' && '🍽️'}
                                            {kategorija.naziv === 'Desert' && '🧁'}
                                            {!['Doručak', 'Ručak', 'Večera', 'Desert']
                                                .includes(kategorija.naziv) && '🍴'}
                                            {' '}{kategorija.naziv}
                                        </NavDropdown.Item>
                                    ))}

                                    <NavDropdown.Divider />

                                    <NavDropdown.Item
                                        onClick={() => {
                                            setPrikaziKategorije(false)
                                            setReceptiOtvoreni(false)
                                            navigate(RouteNames.RECEPTI + '?vegansko=true')
                                        }}>
                                        🌱 Vegansko
                                    </NavDropdown.Item>

                                </>
                            )}

                            <NavDropdown.Divider />
                            <NavDropdown.Item
                                onClick={() => {
                                    setPrikaziKategorije(false)
                                    setReceptiOtvoreni(false)
                                    navigate(RouteNames.JEDINICE_MJERE)
                                }}
                            >
                                ⚖️ Sve jedinice mjera
                            </NavDropdown.Item>
                            <NavDropdown.Item
                                onClick={() => {
                                    setPrikaziKategorije(false)
                                    setReceptiOtvoreni(false)
                                    navigate(RouteNames.SASTOJCI)
                                }}
                            >
                                🥕 Svi sastojci
                            </NavDropdown.Item>
                        </NavDropdown>


                        {jePrijavljen && (
                            <NavDropdown title={
                                <>
                                    <BiHeart color='#e9b88b' size={20} className='me-2' />
                                    Omiljeni
                                </>
                            }
                                id="omiljeni-dropdown">
                                <NavDropdown.Item
                                    onClick={() => navigate(RouteNames.OMILJENI)}
                                > ❤️ Omiljeni </NavDropdown.Item>
                            </NavDropdown>
                        )}
                        {jePrijavljen && (
                            <NavDropdown align="end" title={
                                <>
                                    <BiBookAdd color="#e9b88b" size={20} className='me-2' />
                                    {' '}Dodaj
                                </>
                            } id="dodaj-dropdown">
                                <NavDropdown.Item
                                    onClick={() => navigate(RouteNames.RECEPTI_NOVI)}
                                > 🍲 Dodaj svoj Recept </NavDropdown.Item>

                                <NavDropdown.Item
                                    onClick={() => navigate(RouteNames.KATEGORIJE_NOVI)}>
                                    ✏️ Dodaj svoju kategoriju
                                </NavDropdown.Item>

                                <NavDropdown.Divider />
                                <NavDropdown.Item onClick={() => navigate("/sastojci/novi")}
                                > 🥕 Dodaj sastojak</NavDropdown.Item>

                                <NavDropdown.Item onClick={() => navigate(RouteNames.JEDINICE_MJERE_NOVI)}
                                > ⚖️ Dodaj jedinicu mjere</NavDropdown.Item>
                            </NavDropdown>
                        )}
                        {/* Administracija - samo za administratora */}
                        {jeAdmin && (
                            <NavDropdown title={
                                <>
                                    <BiCog color='#e9b88b' size={20} className='me-2' />
                                    Administracija
                                </>
                            }
                                id="administracija-dropdown">
                                <NavDropdown.Item
                                    onClick={() => navigate(RouteNames.OPERATERI)}
                                >
                                    👥 Operateri
                                </NavDropdown.Item>
                                <NavDropdown.Divider />
                                <NavDropdown.Item
                                    onClick={() => {
                                        setPrikaziKategorije(false)
                                        setReceptiOtvoreni(false)
                                        navigate(RouteNames.GENERIRANJE_PODATAKA)
                                    }}
                                >
                                    🎲 Generiranje podataka
                                </NavDropdown.Item>
                            </NavDropdown>
                        )}
                        {jePrijavljen ? (
                            <>
                                <NavDropdown
                                    title={
                                        <>
                                            <BiUser color="#e9b88b" size={20} className='me-2' />
                                            {prijavljeniOperater.email}
                                        </>
                                    }
                                    id="profil-dropdown"
                                    align="end"
                                >
                                    <NavDropdown.Item
                                        onClick={() => navigate('/moj-profil')}
                                    >
                                        👤 Moj profil
                                    </NavDropdown.Item>

                                    <NavDropdown.Item
                                        onClick={() => navigate('/promjena-lozinke')}
                                    >
                                        🔒 Promjena lozinke
                                    </NavDropdown.Item>
                                </NavDropdown>

                                <Nav.Link onClick={obradiOdjavu}>
                                    <BiLogOut color="#e9b88b" size={20} className='me-2' />
                                    Odjava
                                </Nav.Link>
                            </>
                        ) : (
                            <Nav.Link onClick={() => navigate(RouteNames.PRIJAVA)}>
                                🔐 Prijava
                            </Nav.Link>
                        )}
                    </Nav>
                </Navbar.Collapse >
            </Container >
        </Navbar >


    )
}