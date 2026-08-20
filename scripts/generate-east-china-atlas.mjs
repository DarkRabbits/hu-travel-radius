import { mkdir, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import worldCountries from "@d3-maps/atlas/world/countries/countries-110m";
import chinaAtlas from "cn-atlas/cn-atlas.json" with { type: "json" };
import { meshArcs, quantize } from "topojson-client";
import { presimplify, quantile, simplify } from "topojson-simplify";
import { topology as createTopology } from "topojson-server";

const REGION_PREFIXES = new Set(["31", "32", "33", "34", "35", "36", "37"]);
const outputPath = resolve("src/data/east-china-atlas.json");
const worldOutputPath = resolve("src/data/world-countries-110m.json");
const worldAdmin1OutputPath = resolve("src/data/world-admin1-10m.json");
const NATURAL_EARTH_RELEASE = "v5.1.2";
const NATURAL_EARTH_ADMIN1_URL =
  `https://raw.githubusercontent.com/nvkelso/natural-earth-vector/${NATURAL_EARTH_RELEASE}/geojson/` +
  "ne_10m_admin_1_states_provinces.geojson";
const ADMIN1_QUANTIZATION = 1e5;
const ADMIN1_SIMPLIFICATION_QUANTILE = 0.2;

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

async function fetchJson(url, attempts = 4) {
  let lastError;

  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    try {
      const response = await fetch(url);
      if (!response.ok) throw new Error(`${response.status} ${response.statusText}`);
      return await response.json();
    } catch (error) {
      lastError = error;
      if (attempt < attempts) {
        await new Promise((resolveDelay) => setTimeout(resolveDelay, attempt * 800));
      }
    }
  }

  throw new Error(`Unable to download Natural Earth Admin-1 data from ${url}`, { cause: lastError });
}

function collectUsedArcIds(arcs) {
  const usedArcIds = new Set();
  mapArcReferences(arcs, (reference) => {
    usedArcIds.add(reference < 0 ? ~reference : reference);
    return reference;
  });
  return [...usedArcIds].sort((first, second) => first - second);
}

function remapArcs(arcs, orderedArcIds) {
  const remappedArcIds = new Map(orderedArcIds.map((arcId, index) => [arcId, index]));
  return mapArcReferences(arcs, (reference) => {
    const reversed = reference < 0;
    const originalId = reversed ? ~reference : reference;
    const nextId = remappedArcIds.get(originalId);
    if (nextId === undefined) throw new Error(`Missing arc ${originalId}`);
    return reversed ? ~nextId : nextId;
  });
}

async function buildWorldAdmin1Topology() {
  const source = await fetchJson(NATURAL_EARTH_ADMIN1_URL);
  const features = source.features
    .filter((item) => item.geometry)
    .map((item) => ({
      type: "Feature",
      properties: {
        admin: item.properties?.adm0_a3 ?? item.properties?.ADM0_A3 ?? "",
      },
      geometry: item.geometry,
    }));
  const admin0Units = new Set(features.map((item) => item.properties.admin).filter(Boolean));
  const sourceTopology = createTopology(
    { admin1: { type: "FeatureCollection", features } },
    ADMIN1_QUANTIZATION,
  );
  const boundaryMesh = meshArcs(
    sourceTopology,
    sourceTopology.objects.admin1,
    (first, second) =>
      first !== second &&
      first.properties?.admin !== "" &&
      first.properties?.admin === second.properties?.admin,
  );
  const orderedArcIds = collectUsedArcIds(boundaryMesh.arcs);
  const boundaryTopology = {
    type: "Topology",
    transform: sourceTopology.transform,
    bbox: sourceTopology.bbox,
    objects: {
      boundaries: {
        ...boundaryMesh,
        arcs: remapArcs(boundaryMesh.arcs, orderedArcIds),
      },
    },
    arcs: orderedArcIds.map((arcId) => sourceTopology.arcs[arcId]),
  };
  const weightedTopology = presimplify(boundaryTopology);
  const minimumWeight = quantile(weightedTopology, ADMIN1_SIMPLIFICATION_QUANTILE);
  const simplifiedTopology = quantize(
    simplify(weightedTopology, minimumWeight),
    ADMIN1_QUANTIZATION,
  );

  return {
    ...simplifiedTopology,
    metadata: {
      source: "Natural Earth 10m Admin-1 states and provinces",
      release: NATURAL_EARTH_RELEASE,
      sourceUrl: NATURAL_EARTH_ADMIN1_URL,
      admin1Units: features.length,
      admin0Units: admin0Units.size,
      simplificationQuantile: ADMIN1_SIMPLIFICATION_QUANTILE,
    },
  };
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
const worldAdmin1Topology = await buildWorldAdmin1Topology();

await mkdir(dirname(outputPath), { recursive: true });
await Promise.all([
  writeFile(outputPath, `${JSON.stringify(topology)}\n`, "utf8"),
  writeFile(worldOutputPath, `${JSON.stringify(worldCountries)}\n`, "utf8"),
  writeFile(worldAdmin1OutputPath, `${JSON.stringify(worldAdmin1Topology)}\n`, "utf8"),
]);

console.log(
  `Wrote ${outputPath}: ${objects.provinces.geometries.length} provinces, ` +
    `${objects.prefectures.geometries.length} prefectures, ${topology.arcs.length} arcs`,
);
console.log(
  `Wrote ${worldOutputPath}: ${worldCountries.objects.features.geometries.length} countries and regions, ` +
    `${worldCountries.arcs.length} arcs`,
);
console.log(
  `Wrote ${worldAdmin1OutputPath}: ${worldAdmin1Topology.metadata.admin1Units} first-order divisions across ` +
    `${worldAdmin1Topology.metadata.admin0Units} countries and regions, ${worldAdmin1Topology.arcs.length} arcs`,
);
