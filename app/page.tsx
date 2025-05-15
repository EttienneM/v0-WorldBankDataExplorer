import type { Metadata } from "next"
import WorldBankExplorer from "@/components/world-bank-explorer"
import { JsonDownloader } from "@/components/json-downloader"

export const metadata: Metadata = {
  title: "World Bank Data Explorer",
  description: "Explore and visualize World Bank data across countries and indicators",
}

export default function Page() {
  return (
    <div className="container mx-auto py-8">
      <h1 className="text-3xl font-bold mb-6">World Bank Data Explorer</h1>
      <div className="grid gap-8">
        <JsonDownloader />
        <WorldBankExplorer />
      </div>
    </div>
  )
}
