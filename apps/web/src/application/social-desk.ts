import { ROWS } from "../domain/curve.ts";
import type { RaidView } from "../domain/raid.ts";
import { PLAYER } from "./raiders.ts";
import { byAccuracy, describeProfile, describeRaider } from "./social.ts";
import type { People, SocialView } from "./social.ts";

type Copying = { trader: number; left: number };

type Scene = {
  raid: RaidView;
  avatarOf: (trader: number) => number;
  avatarChoices: number[];
  copying: Copying | null;
};

export class SocialDesk {
  #people: People;
  #view: SocialView | null = null;
  #following = new Set<number>();

  constructor(people: People) {
    this.#people = people;
  }

  isFollowing = (trader: number) => this.#following.has(trader);

  openList(raid: RaidView, title: string, traders: number[]) {
    const others = traders.filter((trader) => trader !== PLAYER);
    if (others.length === 0) return false;
    const ordered = others
      .map((trader) => describeRaider(raid, trader, this.#people))
      .sort(
        (a, b) =>
          Number(this.isFollowing(b.trader)) - Number(this.isFollowing(a.trader)) ||
          byAccuracy(a, b),
      )
      .map(({ trader }) => trader);
    this.#view = { kind: "list", title, traders: ordered };
    return true;
  }

  toggleRaider(trader: number) {
    const view = this.#view;
    const isOpen = view?.kind === "raider" && view.trader === trader;
    if (isOpen) this.back();
    else this.#view = { kind: "raider", trader, from: view };
  }

  showRaider(trader: number) {
    this.#view = { kind: "raider", trader, from: null };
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

  describe({ raid, avatarOf, avatarChoices, copying }: Scene) {
    const view = this.#view;
    const people = this.#people;
    return {
      copying: copying && { name: people.nameOf(copying.trader), left: copying.left },
      raiders:
        view?.kind === "list"
          ? {
              title: view.title,
              people: view.traders.map((trader) => ({
                ...describeRaider(raid, trader, people),
                avatar: avatarOf(trader),
                isFollowing: this.isFollowing(trader),
              })),
            }
          : null,
      profile:
        view?.kind === "raider"
          ? {
              ...describeProfile(raid, view.trader, ROWS, people),
              avatar: avatarOf(view.trader),
              isPlayer: view.trader === PLAYER,
              hasList: view.from !== null,
              avatarChoices,
              isFollowing: this.isFollowing(view.trader),
              isCopying: copying?.trader === view.trader,
            }
          : null,
    };
  }
}
