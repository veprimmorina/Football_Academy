import { pushApi } from '../api/endpoints'

export const isPushSupported = () =>
  typeof window !== 'undefined'
  && 'serviceWorker' in navigator
  && 'PushManager' in window
  && 'Notification' in window

const urlBase64ToUint8Array = (base64String) => {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4)
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/')
  const rawData = window.atob(base64)
  const outputArray = new Uint8Array(rawData.length)
  for (let i = 0; i < rawData.length; i += 1) outputArray[i] = rawData.charCodeAt(i)
  return outputArray
}

export async function ensurePushSubscription({ promptForPermission = false } = {}) {
  if (!isPushSupported()) return { supported: false, subscribed: false }

  let permission = Notification.permission
  if (promptForPermission && permission !== 'granted') {
    permission = await Notification.requestPermission()
  }

  if (permission !== 'granted') {
    return { supported: true, permission, subscribed: false }
  }

  const { publicKey } = await pushApi.publicKey()
  if (!publicKey) throw new Error('Push public key mungon nga serveri.')

  const registration = await navigator.serviceWorker.ready
  let subscription = await registration.pushManager.getSubscription()
  if (!subscription) {
    subscription = await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(publicKey),
    })
  }

  const data = subscription.toJSON()
  await pushApi.subscribe({
    endpoint: data.endpoint,
    p256dh: data.keys.p256dh,
    auth: data.keys.auth,
    expiresAt: data.expirationTime ? new Date(data.expirationTime).toISOString() : null,
    userAgent: navigator.userAgent,
  })

  return { supported: true, permission, subscribed: true }
}