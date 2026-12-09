import {
  connections,
  findCenter,
  assignLocalCoords,
  part2Targets,
  worldCoords,
} from "./core.js";

export function part1(input) {
  return findCenter(connections(input));
}

export function part2(input) {
  const map = connections(input);
  const { positions } = assignLocalCoords(map);
  const { targets, answerId } = part2Targets(map);
  return worldCoords((id) => positions.get(id), targets, answerId).answer;
}
