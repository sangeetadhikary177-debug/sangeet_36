# Claude Usage Tracker

Ek chhota Chrome/Edge/Brave extension jo track karta hai ki aapne **claude.ai**
kitna use kiya — time spent, messages bheje, aur kitni alag conversations
kholi. Sab data sirf aapke browser me (`chrome.storage.local`) store hota
hai — kahi bhi server par nahi bhejta jata.

## Kya track hota hai

- **Time**: jab claude.ai ka tab visible + focused ho, tab har 10 second me
  ek heartbeat jaata hai. Isse "aaj kitni der use kiya" ka andaza milta hai.
- **Messages**: jab aap Enter dabakar ya "Send" button click karke message
  bhejte ho, to counter badh jaata hai (verify karta hai ki input box khali
  hua ya nahi, taaki galat count na ho).
- **Conversations**: jab bhi aap ek nayi `/chat/<id>` URL par jaate ho, wo
  din ke liye unique conversation list me add ho jaati hai.

Data day-wise store hota hai, aur popup me **Today**, **Last 7 days**, aur
**All time** dikhta hai, saath me last 7 din ka ek chhota bar chart.

## Install kaise karein (unpacked extension)

1. Chrome (ya Edge/Brave) me `chrome://extensions` kholein.
2. Top-right me **Developer mode** ON karein.
3. **Load unpacked** par click karein.
4. Is folder (`claude-usage-tracker`) ko select karein.
5. Extension icon toolbar me aa jayega. Claude.ai kholein aur use karna
   shuru karein — popup click karke stats dekh sakte hain.

## Limitations (ईमानदारी से)

- Claude.ai ka HTML/CSS structure kabhi bhi badal sakta hai. Time-tracking
  robust hai (generic visibility/focus signals use karta hai), lekin
  message-count wala heuristic (Enter key / "Send" button detect karna)
  agar Claude apna UI bahut badal de to kabhi-kabhi miss ho sakta hai.
- Agar ek saath do claude.ai tabs khule hon, time ek hi baar count hota hai
  (double-counting nahi hoti) kyunki heartbeat wall-clock time track karta
  hai, per-tab nahi.
- Ye sirf **aapke apne local usage** ka andaza dene ke liye hai — Anthropic
  ke official billing/usage numbers se match karne ki guarantee nahi hai.

## Privacy

Koi network request nahi hoti. `permissions` sirf `storage` aur `alarms`
hain, aur content script sirf `claude.ai` par chalta hai. Data reset karne
ke liye popup me "Reset all data" button hai.
