# The melting launch fee

Every trade on the curve pays a fee. It starts at 20% and melts to 1% in 3 minutes.

![The launch fee over the first minutes of a raid. Point at the line to read it](chart:fee)

## Why it exists

On a normal launch, bots buy in the first second and sell to everyone who comes later. Here the first second is the most expensive one. A bot can still rush in, but it pays 20 times the fee of somebody who waits.

## How fast it melts

The fee drops once every 5 seconds, which is one column on the board. It falls quickly at first and slowly at the end.

| Time since launch | Fee |
| --- | --- |
| 0:00 | 20.0% |
| 0:30 | 12.1% |
| 1:00 | 7.4% |
| 1:30 | 4.5% |
| 2:00 | 2.7% |
| 2:30 | 1.6% |
| 3:00 | 1.0% |

After 3 minutes it stays at 1% until the boss falls.

## What it costs you

The fee applies when you buy **and** when you sell. Here is 0.01 SOL, bought and sold again at once, with nobody else trading:

| When | You get back |
| --- | --- |
| In the first 5 seconds | 0.0064 SOL |
| After 3 minutes | 0.0098 SOL |

## Rush in or wait?

- **Rush in** and you pay the fee, but the price is low.
- **Wait** and the fee melts, but others may have pushed the price up.

That choice is the heart of a raid. [Wait out the fee](/docs/wait-out-the-fee) shows one way to play it, and [Where the fees go](/docs/fees) shows who receives it.
