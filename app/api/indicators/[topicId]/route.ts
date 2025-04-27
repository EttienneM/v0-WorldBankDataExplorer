import { NextResponse } from "next/server"

export async function GET(request: Request, { params }: { params: { topicId: string } }) {
  const { topicId } = params

  try {
    let allIndicators: any[] = []
    let page = 1
    let hasMorePages = true

    while (hasMorePages) {
      const url = `https://api.worldbank.org/v2/topic/${topicId}/indicator?format=json&per_page=500&page=${page}`

      const response = await fetch(url, {
        headers: {
          "Content-Type": "application/json",
        },
      })

      if (!response.ok) {
        throw new Error(`API responded with status: ${response.status}`)
      }

      const data = await response.json()

      if (!data || !Array.isArray(data) || data.length < 2) {
        throw new Error("Invalid API response format")
      }

      const [metadata, indicators] = data

      if (Array.isArray(indicators) && indicators.length > 0) {
        allIndicators = [...allIndicators, ...indicators]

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

    return NextResponse.json(allIndicators)
  } catch (error) {
    console.error(`Error fetching indicators for topic ${topicId}:`, error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to fetch indicators" },
      { status: 500 },
    )
  }
}
