import type { RaidView } from "../domain/raid.ts";
import { PLAYER } from "./raid-board.ts";
import { describeProfile } from "./social.ts";

type View =
  | { kind: "list"; title: string; traders: number[] }
  | { kind: "raider"; trader: number; from: View | null };

type People = {
  nameOf(trader: number): string;
  addressOf(trader: number): string;
  avatarOf(trader: number): number;
};

export class SocialDesk {
  #people: People;
  #view: View | null = null;
  #following = new Set<number>();

  constructor(people: People) {
    this.#people = people;
  }

  isFollowing = (trader: number) => this.#following.has(trader);

  openList(raid: RaidView, title: string, traders: number[]) {
    const others = traders.filter((trader) => trader !== PLAYER);
    if (others.length === 0) return false;
    const ordered = others.toSorted(
      (a, b) =>
        Number(this.isFollowing(b)) - Number(this.isFollowing(a)) ||
        raid.wallets[b].hits - raid.wallets[a].hits,
    );
    this.#view = { kind: "list", title, traders: ordered };
    return true;
  }

  toggleRaider(trader: number) {
    const view = this.#view;
    const isOpen = view?.kind === "raider" && view.trader === trader;
    if (isOpen) this.back();
    else this.#view = { kind: "raider", trader, from: view };
  }

  back() {
    this.#view = this.#view?.kind === "raider" ? this.#view.from : null;
  }

  close() {
    this.#view = null;
  }

  toggleFollow(trader: number) {
    const isFollowing = this.#following.delete(trader);
    if (!isFollowing) this.#following.add(trader);
    return `${isFollowing ? "Unfollowed" : "Following"} ${this.#people.nameOf(trader)}`;
  }

  describe(raid: RaidView) {
    const view = this.#view;
    const introduce = (trader: number) => ({
      name: this.#people.nameOf(trader),
      address: this.#people.addressOf(trader),
      avatar: this.#people.avatarOf(trader),
      isFollowing: this.isFollowing(trader),
    });
    return {
      raiders:
        view?.kind === "list"
          ? {
              title: view.title,
              people: view.traders.map((trader) => ({
                trader,
                hits: raid.wallets[trader].hits,
                ...introduce(trader),
              })),
            }
          : null,
      profile:
        view?.kind === "raider"
          ? {
              ...describeProfile(raid, view.trader),
              ...introduce(view.trader),
              isPlayer: view.trader === PLAYER,
              hasList: view.from !== null,
            }
          : null,
    };
  }
}

export type SocialScene = ReturnType<SocialDesk["describe"]>;
