import { describe, it, expect } from 'vitest'
import Servis from './KategorijaServiceMemorija'

describe('KategorijaServiceMemorija', () => {
    it('get vraća kategorije', async () => {
        const odgovor = await Servis.get()
        expect(odgovor.success).toBe(true)
        expect(odgovor.data.length).toBeGreaterThan(0)
    })

    it('nova kategorija dobiva redoslijed na kraju popisa', async () => {
        const odgovor = await Servis.dodaj({ naziv: 'Testna', generirano: true })
        const popis = (await Servis.get()).data

        expect(odgovor.success).toBe(true)
        expect(popis[popis.length - 1].id).toBe(odgovor.data.id)

        await Servis.obrisi(odgovor.data.id)
    })

    it('dodaj ne mijenja objekt koji je predan', async () => {
        const ulaz = { naziv: 'Netaknuta', generirano: true }

        const odgovor = await Servis.dodaj(ulaz)

        expect(ulaz.id).toBeUndefined()
        await Servis.obrisi(odgovor.data.id)
    })

    it('promijeni i obrisi javljaju grešku za nepostojeću kategoriju', async () => {
        expect((await Servis.promijeni('nepostoji', { naziv: 'x' })).success).toBe(false)
        expect((await Servis.obrisi('nepostoji')).success).toBe(false)
    })

    it('promijeni mijenja naziv i čuva ID', async () => {
        const nova = (await Servis.dodaj({ naziv: 'Staro', generirano: true })).data

        const odgovor = await Servis.promijeni(nova.id, { naziv: 'Novo' })

        expect(odgovor.data.naziv).toBe('Novo')
        expect(odgovor.data.id).toBe(nova.id)
        await Servis.obrisi(nova.id)
    })
})
