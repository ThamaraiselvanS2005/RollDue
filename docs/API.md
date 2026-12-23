# Photo checklist API

Use Node 24 or an ES module bundler. These source modules have no React, storage or network requirements. Run this example from the repository root with `node --input-type=module` and paste the following code.

~~~js
import { fresh, wish, queue, coverage } from './src/engine.js'
import { summary, receipt } from './src/summary.js'

const event = fresh('Farewell')
const shot = wish('Meet at the gate')
event.wishes.push(shot)
console.log(queue(event).map(item => item.w.title))
event.requests.push({
  id: crypto.randomUUID(), wid: shot.id, label: 'Jo',
  taken: true, received: true
})
console.log(coverage(event, shot).status) // Taken
console.log(receipt(event, event.requests[0]))
console.log(summary(event).outside, summary(event).stored) // 1 0
~~~

**Input contract.** Pass a current event from fresh or a validated, migrated event. Use unique IDs. Set wish.need to participant IDs, wish.exact for an exact group and wish.target to a positive integer. Departures use local HH:mm and leaveDay for the day offset. queue accepts an optional epoch time and minute budget. Filter for ready items to exclude unavailable people. Priority 2 is optional.

**Output contract.** coverage returns status, matches and unresolved evidence. summary counts requested slots across wishes. One compatible image may meet two wishes. inventory counts local photos with preview or original bytes, unique attached files, and requests still waiting, received outside or removed after receipt. A metadata-only restore cannot supply image bytes. Check skipped separately. Treat inputs as immutable when computing reports. Evidence editing helpers in evidence.js intentionally mutate a draft.

Run `node --test tests/summary.test.js tests/captures.test.js`. This is an in-repository source interface. No package has been published.
