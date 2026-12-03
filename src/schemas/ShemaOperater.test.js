import { describe, it, expect } from 'vitest'
import {
    ShemaOperater, ShemaPromjenaLozinke, ShemaEmailUloga, ShemaMojaLozinka
} from './ShemaOperater'

const prvaGreska = (rezultat) => rezultat.error.issues[0].message

describe('ShemaOperater', () => {
    const ispravan = { email: 'ana@example.com', lozinka: 'Edunova123!', uloga: 'korisnik' }

    it('prihvaća ispravnog operatera', () => {
        expect(ShemaOperater.safeParse(ispravan).success).toBe(true)
    })

    it('odbija prekratku lozinku', () => {
        const rezultat = ShemaOperater.safeParse({ ...ispravan, lozinka: 'Ab1!' })
        expect(rezultat.success).toBe(false)
        expect(prvaGreska(rezultat)).toBe('Lozinka mora imati najmanje 8 znakova!')
    })

    it('odbija lozinku bez velikog slova, broja ili posebnog znaka', () => {
        for (const lozinka of ['edunova123!', 'EDUNOVA123!', 'Edunovaaaa!', 'Edunova1234']) {
            expect(ShemaOperater.safeParse({ ...ispravan, lozinka }).success).toBe(false)
        }
    })

    it('prazan email daje poruku da je obavezan', () => {
        const rezultat = ShemaOperater.safeParse({ ...ispravan, email: '' })
        expect(rezultat.success).toBe(false)
        expect(prvaGreska(rezultat)).toBe('Email je obavezan!')
    })

    it('neispravan email daje poruku o formatu', () => {
        const rezultat = ShemaOperater.safeParse({ ...ispravan, email: 'ana@' })
        expect(rezultat.success).toBe(false)
        expect(prvaGreska(rezultat)).toBe('Unesite ispravan email format!')
    })

    it('uloga mora biti admin ili korisnik', () => {
        expect(ShemaOperater.safeParse({ ...ispravan, uloga: 'admin' }).success).toBe(true)
        expect(ShemaOperater.safeParse({ ...ispravan, uloga: 'gost' }).success).toBe(false)
    })
})

describe('ShemaPromjenaLozinke', () => {
    it('prihvaća jednake lozinke koje zadovoljavaju pravila', () => {
        const rezultat = ShemaPromjenaLozinke.safeParse({ novaLozinka: 'Nova1234!', potvrdaLozinke: 'Nova1234!' })
        expect(rezultat.success).toBe(true)
    })

    it('odbija lozinke koje se ne podudaraju', () => {
        const rezultat = ShemaPromjenaLozinke.safeParse({ novaLozinka: 'Nova1234!', potvrdaLozinke: 'Druga1234!' })
        expect(rezultat.success).toBe(false)
        expect(prvaGreska(rezultat)).toBe('Lozinke se ne podudaraju!')
        expect(rezultat.error.issues[0].path).toEqual(['potvrdaLozinke'])
    })
})

describe('ShemaMojaLozinka', () => {
    it('traži trenutnu lozinku', () => {
        const rezultat = ShemaMojaLozinka.safeParse({ staraLozinka: '', novaLozinka: 'Nova1234!', potvrdaLozinke: 'Nova1234!' })
        expect(rezultat.success).toBe(false)
        expect(prvaGreska(rezultat)).toBe('Trenutna lozinka je obavezna!')
    })
})

describe('ShemaEmailUloga', () => {
    it('ne zahtijeva lozinku', () => {
        const rezultat = ShemaEmailUloga.safeParse({ email: 'ana@example.com', uloga: 'admin' })
        expect(rezultat.success).toBe(true)
    })
})
