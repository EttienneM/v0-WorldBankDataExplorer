import { NextResponse } from "next/server"

export async function GET(request: Request, { params }: { params: { topicId: string } }) {
  const { topicId } = params

  console.log(`Fetching indicators for topic ID: ${topicId}`)

  try {
    let allIndicators: any[] = []
    let page = 1
    let hasMorePages = true
    const pageSize = 500

    while (hasMorePages) {
      const url = `https://api.worldbank.org/v2/topic/${topicId}/indicator?format=json&per_page=${pageSize}&page=${page}`
      console.log(`Fetching indicators page ${page} from: ${url}`)

      const response = await fetch(url, {
        headers: {
          "Content-Type": "application/json",
        },
        cache: "no-store", // Ensure we don't cache these requests
      })

      if (!response.ok) {
        throw new Error(`API responded with status: ${response.status}`)
      }

      const data = await response.json()

      if (!data || !Array.isArray(data) || data.length < 2) {
        throw new Error("Invalid API response format")
      }

      const [metadata, indicators] = data

      console.log(`Page ${page}: Found ${indicators.length} indicators, total pages: ${metadata.pages}`)

      if (Array.isArray(indicators) && indicators.length > 0) {
        // Format indicators with consistent field names
        const formattedIndicators = indicators.map((indicator: any) => ({
          id: indicator.id,
          name: indicator.name,
          sourceNote: indicator.sourceNote || "",
        }))

        allIndicators = [...allIndicators, ...formattedIndicators]

        // Check if there are more pages
        if (metadata.page < metadata.pages) {
          page++
        } else {
          hasMorePages = false
        }
      } else {
        hasMorePages = false
      }
    }

    console.log(`Total indicators fetched for topic ${topicId}: ${allIndicators.length}`)
    return NextResponse.json(allIndicators)
  } catch (error) {
    console.error(`Error fetching indicators for topic ${topicId}:`, error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to fetch indicators" },
      { status: 500 },
    )
  }
}
