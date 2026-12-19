import { describe, expect, it } from 'vitest'
import { apkStatus, updateError, versionLabel } from '../update'

const idle = {
  apk: { version: '20261216-0905' },
  apkProgress: null,
  installing: false,
  needsPermission: false,
  error: null,
}

describe('versionLabel', () => {
  it('reads the build time of an APK and of a web bundle', () => {
    expect(versionLabel('20261216-0905')).toBe('16 Dec 2026, 09:05')
    expect(versionLabel('20261216-0905-abc1234')).toBe('16 Dec 2026, 09:05')
  })

  it('says when the build was never published', () => {
    expect(versionLabel(null)).toBe('Not published')
    expect(versionLabel('1.0')).toBe('Not published')
  })
})

describe('updateError', () => {
  const unreachable =
    'The update server can’t be reached. Check the home Wi-Fi or the VPN, then try again.'

  it('explains an unreachable server', () => {
    expect(updateError('Failed to fetch')).toBe(unreachable)
    expect(updateError('signal timed out')).toBe(unreachable)
  })

  it('puts the messages of the update module in English', () => {
    expect(updateError('serveur de mises à jour : 500')).toBe('The update server answered 500.')
    expect(updateError("L'installation a échoué : INSTALL_FAILED_INTERNAL_ERROR")).toBe(
      'Installation failed: INSTALL_FAILED_INTERNAL_ERROR'
    )
    expect(updateError("L'installation a échoué.")).toBe('Installation failed.')
    expect(
      updateError("Cet APK n'est pas signé par la même clé que l'app installée : désinstalle l'app")
    ).toBe(
      'This version is signed with another key. Uninstall Sofubo, then install it from Koya’s Artifacts page.'
    )
  })

  it('says that a download failed', () => {
    const text = 'The new version could not be downloaded. Try again.'
    expect(updateError("Téléchargement de l'APK impossible : le serveur répond 404")).toBe(text)
    expect(updateError("L'APK téléchargé est corrompu (empreinte différente).")).toBe(text)
  })

  it('keeps the detail of the other errors', () => {
    expect(updateError('disk full')).toBe('Update failed: disk full')
  })
})

describe('apkStatus', () => {
  it('gives the version ready to install', () => {
    expect(apkStatus(idle)).toEqual({ text: 'Built 16 Dec 2026, 09:05', installable: true })
  })

  it('blocks the button while it downloads or installs', () => {
    expect(apkStatus({ ...idle, apkProgress: 42 })).toEqual({
      text: 'Downloading: 42%',
      installable: false,
    })
    expect(apkStatus({ ...idle, installing: true })).toEqual({
      text: 'Installing…',
      installable: false,
    })
  })

  it('asks for the Android permission, then lets the user try again', () => {
    expect(apkStatus({ ...idle, needsPermission: true })).toEqual({
      text: 'Allow Sofubo to install unknown apps, then come back here.',
      installable: true,
    })
  })

  it('shows a failed install and lets the user try again', () => {
    expect(apkStatus({ ...idle, error: 'refused' })).toEqual({
      text: 'Update failed: refused',
      installable: true,
    })
  })

  it('never offers an APK signed by another key', () => {
    const status = apkStatus({ ...idle, apk: { version: '20261216-0905', signerMismatch: true } })
    expect(status?.installable).toBe(false)
    expect(status?.text).toContain('Uninstall Sofubo')
  })

  it('is null without an APK on offer', () => {
    expect(apkStatus({ ...idle, apk: null })).toBeNull()
  })
})
