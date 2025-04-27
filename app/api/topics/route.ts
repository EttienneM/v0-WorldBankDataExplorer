import { NextResponse } from "next/server"

export async function GET() {
  try {
    const response = await fetch("https://api.worldbank.org/v2/topic?format=json", {
      headers: {
        "Content-Type": "application/json",
      },
    })

    if (!response.ok) {
      throw new Error(`API responded with status: ${response.status}`)
    }

    const data = await response.json()

    if (!data || !Array.isArray(data) || data.length < 2 || !Array.isArray(data[1])) {
      throw new Error("Invalid API response format")
    }

    return NextResponse.json(data[1])
  } catch (error) {
    console.error("Error fetching topics:", error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to fetch topics" },
      { status: 500 },
    )
  }
}
