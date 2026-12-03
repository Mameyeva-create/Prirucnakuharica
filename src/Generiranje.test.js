import { describe, it, expect, vi, beforeEach } from 'vitest'

// Servis recepata se zamjenjuje lažnim, da test ne dira Firebase ni memoriju
vi.mock('./services/recepti/ReceptService', () => ({
    default: { get: vi.fn() }
}))

import ReceptService from './services/recepti/ReceptService'
import { normalizirajNaziv, jedinstvenNaziv, dohvatiKoristene, obrisiGenerirane } from './Generiranje'

describe('normalizirajNaziv', () => {
    it('pretvara u mala slova i uklanja kvačice', () => {
        expect(normalizirajNaziv('Čokoladni KOLAČ')).toBe('cokoladni kolac')
    })

    it('uklanja razmake na početku i kraju', () => {
        expect(normalizirajNaziv('  Jaja  ')).toBe('jaja')
    })

    it('radi i s brojevima', () => {
        expect(normalizirajNaziv(5)).toBe('5')
    })
})

describe('jedinstvenNaziv', () => {
    it('slobodan naziv vraća nepromijenjen i bilježi ga kao zauzet', () => {
        const zauzeti = new Set()
        expect(jedinstvenNaziv('Palačinke', zauzeti)).toBe('Palačinke')
        expect(zauzeti.has('palacinke')).toBe(true)
    })

    it('zauzetom nazivu dodaje redni broj', () => {
        const zauzeti = new Set()
        expect(jedinstvenNaziv('Palačinke', zauzeti)).toBe('Palačinke')
        expect(jedinstvenNaziv('Palačinke', zauzeti)).toBe('Palačinke (2)')
        expect(jedinstvenNaziv('Palačinke', zauzeti)).toBe('Palačinke (3)')
    })

    it('ne razlikuje velika i mala slova ni kvačice', () => {
        const zauzeti = new Set(['palacinke'])
        expect(jedinstvenNaziv('PALAČINKE', zauzeti)).toBe('PALAČINKE (2)')
    })
})

describe('dohvatiKoristene', () => {
    beforeEach(() => {
        ReceptService.get.mockReset()
    })

    it('skuplja ID-ove kategorija, sastojaka i jedinica kao tekst', async () => {
        ReceptService.get.mockResolvedValue({
            data: [
                { kategorija: 'k1', sastojci: [{ sastojak: 's1', jedMjere: 'j1' }, { sastojak: 2, jedMjere: 3 }] },
                { kategorija: 4, sastojci: [{ sastojak: 's1', jedMjere: 'j2' }] }
            ]
        })

        const koristeni = await dohvatiKoristene()

        expect([...koristeni.kategorije].sort()).toEqual(['4', 'k1'])
        expect([...koristeni.sastojci].sort()).toEqual(['2', 's1'])
        expect([...koristeni.jedinice].sort()).toEqual(['3', 'j1', 'j2'])
    })

    it('ignorira recepte bez kategorije i bez sastojaka', async () => {
        ReceptService.get.mockResolvedValue({ data: [{ kategorija: null }, { kategorija: '' }] })

        const koristeni = await dohvatiKoristene()

        expect(koristeni.kategorije.size).toBe(0)
        expect(koristeni.sastojci.size).toBe(0)
        expect(koristeni.jedinice.size).toBe(0)
    })
})

describe('obrisiGenerirane', () => {
    function lazniServis(zapisi) {
        const obrisani = []
        return {
            obrisani,
            get: async () => ({ data: zapisi }),
            obrisi: async (id) => { obrisani.push(id) }
        }
    }

    it('briše samo generirane zapise koji se ne koriste', async () => {
        const servis = lazniServis([
            { id: 'a', generirano: true },
            { id: 'b', generirano: true },
            { id: 'c', generirano: false }
        ])

        const rezultat = await obrisiGenerirane(servis, new Set(['b']))

        expect(servis.obrisani).toEqual(['a'])
        expect(rezultat).toEqual({ obrisano: 1, preskoceno: 1 })
    })

    it('poštuje dodatni uvjet', async () => {
        const servis = lazniServis([
            { id: 'a', generirano: true, izRecepta: true },
            { id: 'b', generirano: true }
        ])

        const rezultat = await obrisiGenerirane(servis, new Set(), undefined, x => x.izRecepta === true)

        expect(servis.obrisani).toEqual(['a'])
        expect(rezultat.obrisano).toBe(1)
    })

    it('ID-ove uspoređuje kao tekst', async () => {
        const servis = lazniServis([{ id: 7, generirano: true }])

        const rezultat = await obrisiGenerirane(servis, new Set(['7']))

        expect(servis.obrisani).toEqual([])
        expect(rezultat.preskoceno).toBe(1)
    })
})
