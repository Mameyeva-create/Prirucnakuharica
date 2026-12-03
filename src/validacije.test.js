import { describe, it, expect } from 'vitest'
import {
    validiraj, receptSchema, stavkaSastojkaSchema, kategorijaSchema, sastojakSchema,
    jedinicaMjereSchema, pretragaSchema, brojGeneriranjaSchema, slikaDatotekaSchema
} from './validacije'

const ispravanRecept = () => ({
    naziv: 'Palačinke',
    kategorija: 'abc123',
    vrijeme: '15',
    opis: 'Brze i jednostavne palačinke.',
    priprema: '',
    sastojci: [{ sastojak: 'sas1', kolicina: '200', jedMjere: 'jm1' }],
    omiljen: false,
    vegansko: false
})

describe('validiraj', () => {
    it('vraća ok i podatke kad je unos ispravan', () => {
        const rezultat = validiraj(kategorijaSchema, { naziv: '  Doručak ' })
        expect(rezultat.ok).toBe(true)
        expect(rezultat.data.naziv).toBe('Doručak')
    })

    it('vraća tekst prve greške kad unos nije ispravan', () => {
        const rezultat = validiraj(kategorijaSchema, { naziv: 'a' })
        expect(rezultat.ok).toBe(false)
        expect(rezultat.greska).toBe('Naziv kategorije mora imati najmanje 2 znaka')
    })
})

describe('receptSchema', () => {
    it('prihvaća ispravan recept i ID-ove sprema kao tekst', () => {
        const rezultat = validiraj(receptSchema, { ...ispravanRecept(), kategorija: 2 })
        expect(rezultat.ok).toBe(true)
        expect(rezultat.data.kategorija).toBe('2')
        expect(rezultat.data.vrijeme).toBe(15)
        expect(rezultat.data.sastojci[0].kolicina).toBe(200)
    })

    it('prihvaća tekstualne ID-ove iz Firebasea', () => {
        const rezultat = validiraj(receptSchema, ispravanRecept())
        expect(rezultat.ok).toBe(true)
        expect(rezultat.data.kategorija).toBe('abc123')
    })

    it('odbija prekratak naziv', () => {
        const rezultat = validiraj(receptSchema, { ...ispravanRecept(), naziv: 'P' })
        expect(rezultat.ok).toBe(false)
        expect(rezultat.greska).toBe('Naziv recepta mora imati najmanje 2 znaka')
    })

    it('odbija recept bez kategorije', () => {
        const rezultat = validiraj(receptSchema, { ...ispravanRecept(), kategorija: '' })
        expect(rezultat.ok).toBe(false)
        expect(rezultat.greska).toBe('Odaberite kategoriju')
    })

    it('odbija vrijeme izvan raspona 1 do 300', () => {
        expect(validiraj(receptSchema, { ...ispravanRecept(), vrijeme: '0' }).ok).toBe(false)
        expect(validiraj(receptSchema, { ...ispravanRecept(), vrijeme: '301' }).ok).toBe(false)
        expect(validiraj(receptSchema, { ...ispravanRecept(), vrijeme: '300' }).ok).toBe(true)
    })

    it('odbija vrijeme koje nije cijeli broj', () => {
        const rezultat = validiraj(receptSchema, { ...ispravanRecept(), vrijeme: '10.5' })
        expect(rezultat.ok).toBe(false)
    })

    it('odbija prekratak opis', () => {
        const rezultat = validiraj(receptSchema, { ...ispravanRecept(), opis: 'abcd' })
        expect(rezultat.ok).toBe(false)
        expect(rezultat.greska).toBe('Opis recepta mora imati najmanje 5 znakova')
    })

    it('odbija recept bez sastojaka', () => {
        const rezultat = validiraj(receptSchema, { ...ispravanRecept(), sastojci: [] })
        expect(rezultat.ok).toBe(false)
        expect(rezultat.greska).toBe('Dodaj barem jedan sastojak u recept')
    })

    it('priprema je neobavezna', () => {
        const { priprema, ...bezPripreme } = ispravanRecept()
        const rezultat = validiraj(receptSchema, bezPripreme)
        expect(rezultat.ok).toBe(true)
        expect(rezultat.data.priprema).toBe('')
    })
})

describe('stavkaSastojkaSchema', () => {
    it('prihvaća decimalnu količinu', () => {
        const rezultat = validiraj(stavkaSastojkaSchema, { sastojak: 1, kolicina: '2.5', jedMjere: 3 })
        expect(rezultat.ok).toBe(true)
        expect(rezultat.data).toEqual({ sastojak: '1', kolicina: 2.5, jedMjere: '3' })
    })

    it('odbija količinu nula ili negativnu', () => {
        expect(validiraj(stavkaSastojkaSchema, { sastojak: 1, kolicina: '0', jedMjere: 1 }).ok).toBe(false)
        expect(validiraj(stavkaSastojkaSchema, { sastojak: 1, kolicina: '-3', jedMjere: 1 }).ok).toBe(false)
    })

    it('odbija neodabranu jedinicu mjere', () => {
        const rezultat = validiraj(stavkaSastojkaSchema, { sastojak: 1, kolicina: '1', jedMjere: '' })
        expect(rezultat.ok).toBe(false)
        expect(rezultat.greska).toBe('Odaberite jedinicu mjere')
    })

    it('odbija ID jednak nuli', () => {
        const rezultat = validiraj(stavkaSastojkaSchema, { sastojak: 0, kolicina: '1', jedMjere: 1 })
        expect(rezultat.ok).toBe(false)
        expect(rezultat.greska).toBe('Odaberite sastojak iz popisa')
    })
})

describe('sheme naziva', () => {
    it('sastojak: prazan naziv se odbija, predug naziv se odbija', () => {
        expect(validiraj(sastojakSchema, { naziv: '   ' }).greska).toBe('Unesite naziv sastojka')
        expect(validiraj(sastojakSchema, { naziv: 'a'.repeat(101) }).greska).toBe('Naziv sastojka je predug')
        expect(validiraj(sastojakSchema, { naziv: 'a'.repeat(100) }).ok).toBe(true)
    })

    it('jedinica mjere: najviše 50 znakova', () => {
        expect(validiraj(jedinicaMjereSchema, { naziv: 'g' }).ok).toBe(true)
        expect(validiraj(jedinicaMjereSchema, { naziv: 'a'.repeat(51) }).greska).toBe('Naziv jedinice mjere je predug')
    })
})

describe('pretragaSchema', () => {
    it('traži najmanje 3 znaka', () => {
        expect(validiraj(pretragaSchema, 'ja').ok).toBe(false)
        expect(validiraj(pretragaSchema, 'jaja').ok).toBe(true)
    })

    it('ne računa razmake', () => {
        expect(validiraj(pretragaSchema, '  ja  ').ok).toBe(false)
    })
})

describe('brojGeneriranjaSchema', () => {
    const shema = brojGeneriranjaSchema(100)

    it('prihvaća broj u rasponu i pretvara tekst u broj', () => {
        expect(validiraj(shema, '5').data).toBe(5)
        expect(validiraj(shema, 100).ok).toBe(true)
    })

    it('odbija 0, preveliki broj, decimalu i tekst', () => {
        expect(validiraj(shema, '0').ok).toBe(false)
        expect(validiraj(shema, '101').ok).toBe(false)
        expect(validiraj(shema, '2.5').ok).toBe(false)
        expect(validiraj(shema, 'abc').ok).toBe(false)
    })

    it('poruka sadrži zadani maksimum', () => {
        expect(validiraj(shema, '500').greska).toBe('Unesi broj između 1 i 100.')
    })
})

describe('slikaDatotekaSchema', () => {
    it('prihvaća sliku', () => {
        const slika = new File(['x'], 'a.png', { type: 'image/png' })
        expect(validiraj(slikaDatotekaSchema, slika).ok).toBe(true)
    })

    it('odbija datoteku koja nije slika', () => {
        const tekst = new File(['x'], 'a.txt', { type: 'text/plain' })
        expect(validiraj(slikaDatotekaSchema, tekst).greska).toBe('Odaberite datoteku slike')
    })
})
