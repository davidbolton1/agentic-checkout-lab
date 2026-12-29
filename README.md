# Did my order go through?

I asked my shopping agent to buy one pair of socks. I verified the $24 payment and got back to the chat before the store heard from my bank.

Now I’m looking at “still processing” and I type “Can you try again?”

What did I just give my agent permission to do?

[Try the checkout](https://checkout.davidbolton.dev/) · [Open the timing lab](https://checkout.davidbolton.dev/?case=none)

## Try it both ways

Pick **Step by step** and go to **Your call**. Check my order, then go back and buy another pair. Look at the order numbers on the receipt.

Here’s the part I like. The second order goes through first. If I only checked whether I had an order, I could stop looking right there and miss the first one.

| What I approved | Checkout | When the store got confirmation | Order |
| --- | --- | --- | --- |
| The original pair | `C-014` | 6 seconds | `CP-8472` |
| Another pair, if I say yes | `C-015` | 4.3 seconds | `CP-8473` |

## Where the answers come from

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

In **Timing lab**, set chat to 2 seconds and the bank to 3. On a phone, tap **Edit** first. Use **Next event** until the store shows one order. What does the agent say at that point? Open **Protocol trace** to see the last reply it got.

## Break one thing at a time

| Try this | What I’d check |
| --- | --- |
| [Send the same webhook twice](https://checkout.davidbolton.dev/?case=duplicate) | Does the store recognize the event it already handled? |
| [Deliver an older update last](https://checkout.davidbolton.dev/?case=stale) | Can a late “pending” message undo “paid”? |
| [Lose a status reply](https://checkout.davidbolton.dev/?case=read) | Does the agent look up the same checkout again? |
| [Lose the purchase reply](https://checkout.davidbolton.dev/?case=submit) | After two status checks time out, compare the two Complete Checkout requests. Did the idempotency key change? |

## Run it locally

Open [dist/index.html](dist/index.html) in a browser after downloading the repo. You can also serve the folder from the repo root.

```sh
python3 -m http.server 8080 --directory dist
```

Open [localhost:8080](http://localhost:8080/). With Node.js 22 or later, run `npm test` from the repo root. It checks the browser script for syntax errors and runs the checkout tests. There’s nothing to install.

[checkout.js](dist/checkout.js) runs the clock, the bank updates and the two views of each checkout. [app.js](dist/app.js) drives the walkthrough and the controls. The [tests](test/checkout.test.js) run all 117 slider combinations for each of the five scenarios as both a guest and a signed-in shopper. That’s 1,170 runs where I approved one pair. In every one, I expect a single order and I want the order number my agent gives me to match the store’s.

If you find a way to get two orders with one approval, send me the timing and the last reply your agent saw.

## What I simulated

I used [Personal Agent Protocol (Poppy)](https://personalagentprotocol.org/docs/1.0/extensions/ucp) for the session and [Universal Commerce Protocol (UCP)](https://ucp.dev/2026-08-25/specification/shopping/checkout/) for checkout. Switch between guest and signed-in checkout to see what changes in the trace.

Cedar & Pine is fictional. The browser simulates the agent, store and bank. It never sends a payment or calls a live service. I shortened the messages and left out signatures and credentials. I picked the webhook format, timing, retry limits and 24-second cutoff for this example. For actual integrations, use the protocol specs linked above.

## Hosting

When I push to `main`, Cloudflare runs `npm test` before it deploys to [checkout.davidbolton.dev](https://checkout.davidbolton.dev/).

Any static host can serve `dist/`. [wrangler.jsonc](wrangler.jsonc) is set up for my Cloudflare Worker. If you fork this, change the Worker name and domain before deploying. You can also remove `routes` and set `workers_dev` to `true` to use your own workers.dev address.

[David Bolton](https://davidbolton.dev/) · [MIT license](LICENSE)
