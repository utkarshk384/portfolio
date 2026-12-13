/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: {
    appDir: true,
  },
  images: {
    domains: ["i.scdn.co"],
  },

  redirects: async () => {
    return [
      {
        source: "/home",
        destination: "/",
        permanent: true,
      },
      {
        source: "/about",
        destination: "/#about",
        permanent: true,
      },
      {
        source: "/experience",
        destination: "/#experience",
        permanent: true,
      },
      {
        source: "/projects",
        destination: "/#projects",
        permanent: true,
      },
      {
        source: "/certifications",
        destination: "/#certifications",
        permanent: true,
      },
      {
        source: "/contact",
        destination: "/#footer",
        permanent: true,
      },
      {
        source: "/tools",
        destination: "/#tools",
        permanent: true,
      },
    ];
  },
};

module.exports = nextConfig;
