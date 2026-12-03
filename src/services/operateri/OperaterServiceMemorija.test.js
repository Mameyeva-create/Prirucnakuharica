import { describe, it, expect } from 'vitest'
import Servis from './OperaterServiceMemorija'

const LOZINKA = 'Edunova123!'
const PORUKA = 'Email i lozinka ne odgovaraju'

describe('OperaterServiceMemorija: prijava', () => {
    it('prijavljuje admina s ispravnom lozinkom', async () => {
        const odgovor = await Servis.prijava('admin@edunova.hr', LOZINKA)

        expect(odgovor.success).toBe(true)
        expect(odgovor.data.uloga).toBe('admin')
        expect(odgovor.data.lozinka).toBeUndefined()
    })

    it('ne razlikuje velika i mala slova niti razmake u emailu', async () => {
        const odgovor = await Servis.prijava('  ADMIN@Edunova.hr ', LOZINKA)
        expect(odgovor.success).toBe(true)
    })

    it('pogrešna lozinka i nepoznat email daju istu poruku', async () => {
        const pogresnaLozinka = await Servis.prijava('admin@edunova.hr', 'Kriva123!')
        const nepoznatEmail = await Servis.prijava('nitko@edunova.hr', LOZINKA)

        expect(pogresnaLozinka.success).toBe(false)
        expect(nepoznatEmail.success).toBe(false)
        expect(pogresnaLozinka.message).toBe(PORUKA)
        expect(nepoznatEmail.message).toBe(PORUKA)
    })
})

describe('OperaterServiceMemorija: popis', () => {
    it('get ne vraća lozinke', async () => {
        const odgovor = await Servis.get()

        expect(odgovor.success).toBe(true)
        expect(odgovor.data.length).toBeGreaterThan(0)
        for (const operater of odgovor.data) {
            expect(operater.lozinka).toBeUndefined()
        }
    })
})

describe('OperaterServiceMemorija: dodaj', () => {
    it('sprema email malim slovima, uloga je zadano korisnik, lozinka je hashirana', async () => {
        const odgovor = await Servis.dodaj({ email: '  Test.Korisnik@Example.com ', lozinka: LOZINKA })

        expect(odgovor.success).toBe(true)
        expect(odgovor.data.email).toBe('test.korisnik@example.com')
        expect(odgovor.data.uloga).toBe('korisnik')

        // prijava radi s običnom lozinkom, što znači da je u pozadini spremljen ispravan hash
        const prijava = await Servis.prijava('test.korisnik@example.com', LOZINKA)
        expect(prijava.success).toBe(true)

        await Servis.obrisi(odgovor.data.id)
    })

    it('odbija email koji već postoji, bez obzira na velika i mala slova', async () => {
        const odgovor = await Servis.dodaj({ email: 'ADMIN@edunova.hr', lozinka: LOZINKA })

        expect(odgovor.success).toBe(false)
        expect(odgovor.message).toBe('Operater s ovim emailom već postoji')
    })

    it('čuva zadanu ulogu', async () => {
        const odgovor = await Servis.dodaj({ email: 'drugi.admin@example.com', lozinka: LOZINKA, uloga: 'admin' })

        expect(odgovor.data.uloga).toBe('admin')
        await Servis.obrisi(odgovor.data.id)
    })
})

describe('OperaterServiceMemorija: promjena lozinke i brisanje', () => {
    it('nakon promjene lozinke vrijedi samo nova', async () => {
        const novi = (await Servis.dodaj({ email: 'lozinka.test@example.com', lozinka: LOZINKA })).data

        const promjena = await Servis.promijeniLozinku(novi.id, 'Nova1234!')

        expect(promjena.success).toBe(true)
        expect((await Servis.prijava('lozinka.test@example.com', LOZINKA)).success).toBe(false)
        expect((await Servis.prijava('lozinka.test@example.com', 'Nova1234!')).success).toBe(true)

        await Servis.obrisi(novi.id)
    })

    it('obrisi uklanja operatera, a drugi put vraća success false', async () => {
        const novi = (await Servis.dodaj({ email: 'brisanje@example.com', lozinka: LOZINKA })).data

        expect((await Servis.obrisi(novi.id)).success).toBe(true)
        expect((await Servis.obrisi(novi.id)).success).toBe(false)
    })
})
