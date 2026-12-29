# Did I just spend $48 on socks?

I asked my shopping agent to buy one pair for $24. I verified the payment and got back to the chat before the store heard from my bank. My order still says “processing” so I type “Can you try again?”

[**Try both answers**](https://checkout.davidbolton.dev/?case=try-again) · [Full walkthrough (0:59)](https://checkout.davidbolton.dev/) · [Compare two runs](https://checkout.davidbolton.dev/?case=compare)

[![Try the simulated checkout. Should my shopping agent check my $24 order or buy another pair?](dist/preview.jpg)](https://checkout.davidbolton.dev/?case=try-again)

## The second order goes through first

If I approve another pair and you check the store at 4.3 seconds, you’ll see exactly one order for $24. Looks right until you check which one it is.

| When the store heard from my bank | What I approved | Checkout | Order |
| --- | --- | --- | --- |
| 4.3 seconds | Another pair | `C-015` | `CP-8473` |
| 6 seconds | The original pair | `C-014` | `CP-8472` |

Open **Protocol trace** on the $48 receipt and look for **Second purchase approved**. Close the trace and pick **Choose again**, then **Check my order**. My agent looks up `C-014` again and I get the one pair I asked for.

## I got back later and got my answer sooner

In the walkthrough I ask my agent to check again at 3 seconds. It waits four seconds, looks up `C-014` and gets my order number at 7.35. What if I hadn’t asked?

Pick **Compare timing** on either receipt. Even if I spent $48, I’m only checking on the first $24 order here. **Back to my receipt** takes me back to the choice I made.

[With the bank at 6 seconds](https://checkout.davidbolton.dev/?case=compare&back=2&bank=6), my agent checks on its own. If I get back to chat at 2 seconds it confirms the order at 10.4. If I get back at 3 it confirms at 7.05.

Pick **Jump to 6.05s**. The store has my order but my agent just got a reply that says “processing.” It asked at 5.7 seconds and the bank update came in while the reply was on its way. My agent waits another four seconds before it checks again.

Move the bank back to [5 seconds](https://checkout.davidbolton.dev/?case=compare&back=2&bank=5) and the result flips. **Copy link** saves the timing in the URL so somebody else can replay exactly what you saw.

I set the reply time to 350 milliseconds and the waits between checks to 1, 2 and then 4 seconds. With those settings, coming back a second later gets me an earlier answer in [28 of the 104 comparisons](test/checkout.test.js). That result depends on how often the agent checks.

## Lost replies and late webhooks

| Try this | What I’d check |
| --- | --- |
| [Lose the purchase reply](https://checkout.davidbolton.dev/?case=submit) | After two status checks time out, compare the two Complete Checkout requests. Did the idempotency key change? |
| [Lose a status reply](https://checkout.davidbolton.dev/?case=read) | Does the agent look up the same checkout again? |
| [Send the same webhook twice](https://checkout.davidbolton.dev/?case=duplicate) | Does the store recognize the event it already handled? |
| [Deliver an older update last](https://checkout.davidbolton.dev/?case=stale) | Can a late “pending” message undo “paid”? |

## When the store knows before my agent

The store has its own record of the checkout. My agent only knows what came back in the last reply. Here’s what happens if I just check on the first pair.

```mermaid
sequenceDiagram
    actor Me as Shopper
    participant Agent as Shopping agent
    participant Store as Cedar and Pine
    participant Bank
    Me->>Agent: Approve one pair for $24
    Agent->>Store: Complete checkout C-014
    Store-->>Agent: Payment verification required
    Me->>Bank: Verify via the store page
    Me->>Agent: Did my order go through?
    Agent->>Store: Get checkout C-014
    Store-->>Agent: Still processing
    Bank-->>Store: Payment confirmed
    Note over Agent,Store: The store has an order. The agent hasn't heard yet.
    Agent->>Store: Get checkout C-014
    Store-->>Agent: Order CP-8472
    Agent-->>Me: One pair for $24
```

In the [timing lab](https://checkout.davidbolton.dev/?case=none), set chat to 2 seconds and the bank to 3. On a phone, tap **Edit** first. Use **Next event** until the store shows one order. What does the agent say at that point? Open **Protocol trace** to see the last reply it got.

## Run it locally

Open [dist/index.html](dist/index.html) in a browser after downloading the repo. You can also serve the folder from the repo root.

```sh
python3 -m http.server 8080 --directory dist
```

Open [localhost:8080](http://localhost:8080/). With Node.js 22 or later, run `npm test` from the repo root. It checks the browser script for syntax errors and runs the checkout tests. There’s nothing to install.

[checkout.js](dist/checkout.js) runs the clock, the bank updates and the two views of each checkout. [app.js](dist/app.js) drives the walkthrough and the controls.

The [tests](test/checkout.test.js) run each of the five scenarios as a guest and as a signed-in shopper. They vary when I get back to chat and when the bank tells the store. The lost purchase reply skips browser verification so changing my return time shouldn’t matter there.

Across 1,170 runs where I approved one pair, I expect one order and I want the number my agent gives me to match the store’s. Separate tests cover what happens when I actually approve another pair.

If you find a way to get two orders with one approval, send me the timing and the last reply your agent saw.

## What I simulated

I used [Personal Agent Protocol (Poppy)](https://personalagentprotocol.org/docs/1.0/extensions/ucp) for the session and [Universal Commerce Protocol (UCP)](https://ucp.dev/2026-08-25/specification/shopping/checkout/) for checkout. Switch between guest and signed-in checkout to see what changes in the trace.

Cedar & Pine is fictional. The browser simulates the agent, store and bank. It never sends a payment or calls a live service. I shortened the messages and left out signatures and credentials. I picked the webhook format, timing, retry limits and 24-second cutoff for this example. For actual integrations, use the protocol specs linked above.

## Hosting

When I push to `main`, Cloudflare runs `npm test` before it deploys to [checkout.davidbolton.dev](https://checkout.davidbolton.dev/). Wrangler runs [the build](scripts/build.js) to ship the simulator and the page controls in one script. The filename changes whenever either one changes.

For another static host, run `npm run build` and serve `.worker-assets/`. [wrangler.jsonc](wrangler.jsonc) is set up for my Cloudflare Worker. If you fork this, change the Worker name and domain before deploying. You can also remove `routes` and set `workers_dev` to `true` to use your own workers.dev address.

[David Bolton](https://davidbolton.dev/) · [MIT license](LICENSE)
