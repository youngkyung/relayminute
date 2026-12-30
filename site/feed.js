// Fictional notices. All scheduling math uses UTC instants; display uses station time.
export const policy = Object.freeze({
  reserve: 180, deskMargin: 10, maximumAge: 15,
  zone: 'Asia/Seoul', flight: 'RM 204', date: '2027-01-12'
})
const at = time => policy.date+'T'+time+':00+09:00'
export const booking = Object.freeze({
  service: 'RM 204', date: policy.date, travel: 60,
  departure: at('12:05'), cutoff: at('09:15'), cancelled: false
})
function notice(id, headline, seen, source, patch, options={}) {
  return {id, headline, received:at(seen), reported:at(seen),
    source, patch, service:booking.service, date:booking.date, ...options}
}
export const feed = [
  notice('R01','A ticket sets the first reminder','06:55','ticket',{}),
  notice('R02','Flight delayed by one hour','07:01','airline',{departure:at('13:05')}),
  notice('R03','A later check-in deadline','07:03','airport',{cutoff:at('10:15')}),
  notice('R04','Traffic adds 25 minutes','07:05','roads',{travel:85}),
  notice('R04','The same traffic notice arrives again','07:06','roads',{travel:85},{reported:at('07:05')}),
  notice('R05','An old forecast resurfaces','07:08','roads',{travel:47},{reported:at('07:04')}),
  notice('R06','Another date, same flight number','07:09','airline',{departure:at('14:00')},{date:'2027-01-13'}),
  notice('R07','Someone posts a gate rumour','07:10','social',{departure:at('16:10')}),
  notice('R08','Part of the delay is recovered','07:12','airline',{departure:at('12:45')}),
  notice('R09','A new desk notice has expired','07:13','airport',{cutoff:at('09:10')},{reported:at('06:51')}),
  notice('R10','The drive gets shorter','07:14','roads',{travel:55}),
  notice('R11','The desk will close earlier','07:15','airport',{cutoff:at('09:40')}),
  notice('R12','No new desk deadline supplied','07:16','airport',{cutoff:null}),
  notice('R13','A closure makes leaving urgent','07:17','roads',{travel:140}),
  notice('R14','The closure continues','07:18','roads',{travel:143}),
  notice('R15','The airline cancels the flight','07:19','airline',{cancelled:true}),
  notice('R16','A late road update comes in','07:20','roads',{travel:50})
]
export const rules = {
  identity:'Match the flight and local date. Only the airline can change the departure or cancel. The airport owns the desk cutoff. Traffic owns the drive time. Ignore duplicate, conflicting, expired and out-of-order reports.',
  buffer:'Aim to arrive 180 minutes before takeoff. Allow 10 minutes at the desk before check-in closes. Use the earlier arrival deadline. Subtract the drive once.',
  dispatch:'Keep only one active departure reminder. When the safe time has passed, signal leave now once. A confirmed cancellation retires the reminder.'
}
