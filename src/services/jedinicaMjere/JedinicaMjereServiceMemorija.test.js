import { describe, it, expect } from 'vitest'
import Servis from './JedinicaMjereServiceMemorija'

describe('JedinicaMjereServiceMemorija', () => {
    it('get vraća jedinice poredane po nazivu', async () => {
        const odgovor = await Servis.get()
        const nazivi = odgovor.data.map(j => j.naziv)

        expect(odgovor.success).toBe(true)
        expect(nazivi).toEqual([...nazivi].sort((a, b) => a.localeCompare(b, 'hr')))
    })

    it('dodaj vraća novi zapis s novim ID-om', async () => {
        const prije = (await Servis.get()).data
        const najveciId = Math.max(...prije.map(j => Number(j.id)))

        const odgovor = await Servis.dodaj({ naziv: 'testna', generirano: true })

        expect(odgovor.success).toBe(true)
        expect(Number(odgovor.data.id)).toBe(najveciId + 1)
        expect((await Servis.get()).data).toHaveLength(prije.length + 1)

        await Servis.obrisi(odgovor.data.id)
    })

    it('getById radi s brojem i s tekstom', async () => {
        const nova = (await Servis.dodaj({ naziv: 'testna2', generirano: true })).data

        expect((await Servis.getById(nova.id)).data.naziv).toBe('testna2')
        expect((await Servis.getById(String(nova.id))).data.naziv).toBe('testna2')

        await Servis.obrisi(nova.id)
    })

    it('getById za nepostojeći ID vraća success false', async () => {
        const odgovor = await Servis.getById('nepostoji')
        expect(odgovor.success).toBe(false)
        expect(odgovor.data).toBeNull()
    })

    it('promijeni mijenja naziv, a ID ostaje isti', async () => {
        const nova = (await Servis.dodaj({ naziv: 'staro', generirano: true })).data

        const odgovor = await Servis.promijeni(nova.id, { naziv: 'novo', id: 9999 })

        expect(odgovor.success).toBe(true)
        expect(odgovor.data.naziv).toBe('novo')
        expect(odgovor.data.id).toBe(nova.id)

        await Servis.obrisi(nova.id)
    })

    it('promijeni nepostojeće jedinice vraća success false', async () => {
        const odgovor = await Servis.promijeni('nepostoji', { naziv: 'x' })
        expect(odgovor.success).toBe(false)
    })

    it('obrisi uklanja zapis, a drugi put vraća success false', async () => {
        const nova = (await Servis.dodaj({ naziv: 'zaBrisanje', generirano: true })).data

        expect((await Servis.obrisi(nova.id)).success).toBe(true)
        expect((await Servis.getById(nova.id)).success).toBe(false)
        expect((await Servis.obrisi(nova.id)).success).toBe(false)
    })
})
