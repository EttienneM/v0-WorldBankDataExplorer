import { NextResponse } from "next/server"

export async function GET() {
  try {
    const response = await fetch("https://api.worldbank.org/v2/country?format=json&per_page=300", {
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

    // Filter out aggregates and regions
    const countries = data[1].filter(
      (country: any) => country.iso2Code && country.iso2Code.length === 2 && country.id !== "1W", // World aggregate
    )

    // Sort alphabetically
    countries.sort((a: any, b: any) => a.name.localeCompare(b.name))

    return NextResponse.json(countries)
  } catch (error) {
    console.error("Error fetching countries:", error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to fetch countries" },
      { status: 500 },
    )
  }
}
