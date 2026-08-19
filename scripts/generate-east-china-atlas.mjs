import { mkdir, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import chinaAtlas from "cn-atlas/cn-atlas.json" with { type: "json" };

const REGION_PREFIXES = new Set(["31", "32", "33", "34", "35", "36", "37"]);
const outputPath = resolve("src/data/east-china-atlas.json");

function regionCode(geometry) {
  return String(geometry.properties?.["区划码"] ?? geometry.properties?.id ?? "").slice(0, 2);
}

function filterObject(object) {
  return {
    ...object,
    geometries: object.geometries.filter((geometry) => REGION_PREFIXES.has(regionCode(geometry))),
  };
}

function mapArcReferences(value, transform) {
  if (typeof value === "number") {
    return transform(value);
  }
  return value.map((item) => mapArcReferences(item, transform));
}

const objects = {
  provinces: filterObject(chinaAtlas.objects.provinces),
  prefectures: filterObject(chinaAtlas.objects.prefectures),
};
const usedArcIds = new Set();

for (const object of Object.values(objects)) {
  for (const geometry of object.geometries) {
    mapArcReferences(geometry.arcs, (reference) => {
      usedArcIds.add(reference < 0 ? ~reference : reference);
      return reference;
    });
  }
}

const orderedArcIds = [...usedArcIds].sort((first, second) => first - second);
const remappedArcIds = new Map(orderedArcIds.map((arcId, index) => [arcId, index]));

for (const object of Object.values(objects)) {
  for (const geometry of object.geometries) {
    geometry.arcs = mapArcReferences(geometry.arcs, (reference) => {
      const reversed = reference < 0;
      const originalId = reversed ? ~reference : reference;
      const nextId = remappedArcIds.get(originalId);
      if (nextId === undefined) throw new Error(`Missing arc ${originalId}`);
      return reversed ? ~nextId : nextId;
    });
  }
}

const topology = {
  type: "Topology",
  transform: chinaAtlas.transform,
  objects,
  arcs: orderedArcIds.map((arcId) => chinaAtlas.arcs[arcId]),
};

await mkdir(dirname(outputPath), { recursive: true });
await writeFile(outputPath, `${JSON.stringify(topology)}\n`, "utf8");

console.log(
  `Wrote ${outputPath}: ${objects.provinces.geometries.length} provinces, ` +
    `${objects.prefectures.geometries.length} prefectures, ${topology.arcs.length} arcs`,
);
