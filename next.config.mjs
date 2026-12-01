import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { BASE_URL } from "./app/site.mjs";
import downloadFiles from "./src/content/downloads.json" with { type: "json" };

const projectRoot = dirname(fileURLToPath(import.meta.url));

const legacyCases = [
  ["work", "national-mercantile-exchange", "namex"],
  ["work", "lukoil-rnp-trading", "lukoilrnpt"],
  ["work", "kalashnikov-group", "kalashnikov"],
  ["work", "thomson-reuters", "thomsonreuters"],
  ["projects", "mad-burglar-cat", "madburglarcat"],
  ["activities", "stroke-off", "strokeoff"],
  ["activities", "svitya-website", "svityacom"],
];

const nextConfig = {
  agentRules: false,
  output: "standalone",
  outputFileTracingRoot: projectRoot,
  experimental: { globalNotFound: true },
  async redirects() {
    return [
      {
        source: "/:path*",
        has: [{ type: "host", value: "www\\.svitya\\.com" }],
        destination: `${BASE_URL}/:path*`,
        permanent: true,
      },
      { source: "/index.html", destination: "/", permanent: true },
      { source: "/:lang(ru|en)", destination: "/:lang/about", permanent: true },
      ...legacyCases.map(([section, previous, current]) => ({
        source: `/:lang(ru|en)/${section}/${previous}`,
        destination: `/:lang/${section}/${current}`,
        permanent: true,
      })),
      {
        source: "/materials/activities/strokeoff/first-banch.png",
        destination: "/materials/activities/strokeoff/first-batch.png",
        permanent: true,
      },
    ];
  },
  async headers() {
    const entries = Object.entries(downloadFiles);
    const downloadHeaders = entries.map(([source, { filename }]) => ({
      source: encodeURI(source),
      headers: [
        {
          key: "Content-Disposition",
          value: `inline; filename*=UTF-8''${encodeURIComponent(filename)}`,
        },
        ...(source.endsWith(".fig")
          ? [{ key: "Content-Type", value: "application/octet-stream" }]
          : []),
      ],
    }));
    const originalHeaders = entries
      .filter(([, file]) => file.originalSrc)
      .map(([canonicalPath, file]) => ({
        source: encodeURI(file.originalSrc),
        headers: [
          { key: "Link", value: `<${BASE_URL}${encodeURI(canonicalPath)}>; rel="canonical"` },
        ],
      }));
    return [...downloadHeaders, ...originalHeaders];
  },
};

export default nextConfig;
