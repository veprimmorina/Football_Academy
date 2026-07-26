// Shared formatting helpers + enum label maps (Albanian).

export const positionLabels = {
  Goalkeeper: 'Portier', RightBack: 'Mbrojtës i djathtë', CenterBack: 'Mbrojtës qendror',
  LeftBack: 'Mbrojtës i majtë', DefensiveMidfielder: 'Mesfushor mbrojtës',
  CentralMidfielder: 'Mesfushor qendror', AttackingMidfielder: 'Mesfushor sulmues',
  RightWinger: 'Krah i djathtë', LeftWinger: 'Krah i majtë',
  Striker: 'Sulmues', SecondStriker: 'Sulmues i dytë',
}
export const positionOptions = Object.keys(positionLabels)

export const footLabels = { Right: 'E djathtë', Left: 'E majtë', Both: 'Të dyja' }
export const statusLabels = { Active: 'Aktiv', Inactive: 'Joaktiv', Injured: 'I dëmtuar', OnLoan: 'Me huazim' }
export const appStatusLabels = { Pending: 'Në pritje', Approved: 'Aprovuar', Rejected: 'Refuzuar', Waitlist: 'Listë pritjeje' }
export const attendanceLabels = { Present: 'Prezent', Absent: 'Mungesë', Late: 'Vonesë', Excused: 'I justifikuar' }
export const matchTypeLabels = { League: 'Ligë', Cup: 'Kupë', Friendly: 'Miqësore', Tournament: 'Turne' }
export const matchResultLabels = { NotPlayed: 'Pa luajtur', Win: 'Fitore', Draw: 'Barazim', Loss: 'Humbje' }
export const paymentStatusLabels = { Pending: 'Në pritje', Paid: 'Paguar', Overdue: 'Vonuar', Waived: 'Falur' }

export const months = ['Janar', 'Shkurt', 'Mars', 'Prill', 'Maj', 'Qershor',
  'Korrik', 'Gusht', 'Shtator', 'Tetor', 'Nëntor', 'Dhjetor']

export const fmtDate = (d) => d ? new Date(d).toLocaleDateString('sq-AL', { day: '2-digit', month: 'short', year: 'numeric' }) : '—'
export const fmtDateTime = (d) => d ? new Date(d).toLocaleString('sq-AL', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—'
export const fmtTime = (d) => d ? new Date(d).toLocaleTimeString('sq-AL', { hour: '2-digit', minute: '2-digit' }) : '—'

export const initials = (name = '') =>
  name.trim().split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase() || '').join('')

// Converts <input type="date"> / "datetime-local" to an ISO string while
// preserving the local wall-clock value selected by the user.
export const toIso = (val) => {
  if (!val) return null
  const d = new Date(val)
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset())
  return d.toISOString()
}
