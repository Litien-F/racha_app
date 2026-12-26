import { PLAYER_ATTRS, playerOverall, type PlayerAttributes, type PlayerVoteAverage } from "@/domain/player";

export type PlayerVoteInput = {
  anonymous: boolean;
  voterName: string | null;
  attributes: PlayerAttributes;
};

export function emptyVoteAverage(): PlayerVoteAverage {
  return {
    voteCount: 0,
    overall: 0,
    attributes: { attack: 0, speed: 0, defense: 0, technique: 0, strength: 0 },
  };
}

export function averagePlayerVotes(votes: PlayerAttributes[]): PlayerVoteAverage | null {
  if (votes.length === 0) return null;

  const totals: PlayerAttributes = { attack: 0, speed: 0, defense: 0, technique: 0, strength: 0 };
  for (const vote of votes) {
    for (const item of PLAYER_ATTRS) {
      totals[item.key] += vote[item.key];
    }
  }

  const attributes = Object.fromEntries(
    PLAYER_ATTRS.map((item) => [item.key, round2(totals[item.key] / votes.length)]),
  ) as PlayerAttributes;

  return {
    voteCount: votes.length,
    overall: round2(playerOverall(attributes)),
    attributes,
  };
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}
