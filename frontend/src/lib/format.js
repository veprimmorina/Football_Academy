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
export const fmtDateTime = (date) => {
 const d = new Date(date);

  const formatter = new Intl.DateTimeFormat('sq-AL', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false
  });

  return formatter.format(d);
};
export const fmtTime = (date) => {
  const d = new Date(date + (date.endsWith('Z') ? '' : 'Z'));

  return d.toLocaleTimeString('sq-AL', {
    hour: '2-digit',
    minute: '2-digit'
  });
};

export const fmtChatTime = (date) => {

  const d = new Date(date);
  const now = new Date();

  const isToday =
    d.getDate() === now.getDate() &&
    d.getMonth() === now.getMonth() &&
    d.getFullYear() === now.getFullYear();

  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);

  const isYesterday =
    d.getDate() === yesterday.getDate() &&
    d.getMonth() === yesterday.getMonth() &&
    d.getFullYear() === yesterday.getFullYear();

  if (isToday) {
    return d.toLocaleTimeString('sq-AL', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false
    });
  }

  if (isYesterday) {
    return `Dje ${d.toLocaleTimeString('sq-AL', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false
    })}`;
  }

  if (d.getFullYear() === now.getFullYear()) {
    return d.toLocaleDateString('sq-AL', {
      day: 'numeric',
      month: 'long'
    }) +
      ' ' +
      d.toLocaleTimeString('sq-AL', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: false
      });
  }

    
  return d.toLocaleDateString('sq-AL', {
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  }) +
    ' ' +
    d.toLocaleTimeString('sq-AL', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false
    });

};

export const fmtChatDateDivider = (date) => {
  const d = new Date(date);
  const now = new Date();

  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const current = new Date(d.getFullYear(), d.getMonth(), d.getDate());

  const diffDays = Math.floor((today - current) / 86400000);

  if (diffDays === 0) return 'Sot';
  if (diffDays === 1) return 'Dje';

  return d.toLocaleDateString('sq-AL', {
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  });
};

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
