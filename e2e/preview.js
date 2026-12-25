import { preview } from "vite";

export default async function setup() {
  const server = await preview({
    preview: { host: "127.0.0.1", port: 4173, strictPort: true },
  });
  return () => server.close();
}
