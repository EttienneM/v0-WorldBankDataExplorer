import { NextResponse } from "next/server"

export async function GET(request: Request) {
  const url = new URL(request.url)
  const countryIds = url.searchParams.get("countries")
  const indicatorId = url.searchParams.get("indicator")
  const startYear = url.searchParams.get("startYear") || (new Date().getFullYear() - 20).toString()
  const endYear = url.searchParams.get("endYear") || new Date().getFullYear().toString()

  if (!countryIds || !indicatorId) {
    return NextResponse.json({ error: "Missing required parameters: countries and indicator" }, { status: 400 })
  }

  try {
    const apiUrl = `https://api.worldbank.org/v2/country/${countryIds}/indicator/${indicatorId}?date=${startYear}:${endYear}&format=json&per_page=1000`

    const response = await fetch(apiUrl, {
      headers: {
        "Content-Type": "application/json",
      },
    })

    if (!response.ok) {
      throw new Error(`API responded with status: ${response.status}`)
    }

    const data = await response.json()

    if (!data || !Array.isArray(data) || data.length < 2 || !Array.isArray(data[1])) {
      return NextResponse.json([])
    }

    const formattedData = data[1]
      .filter((item: any) => item.value !== null)
      .map((item: any) => ({
        country: item.country.value,
        indicator: item.indicator.value,
        year: Number.parseInt(item.date),
        value: Number.parseFloat(item.value),
      }))

    return NextResponse.json(formattedData)
  } catch (error) {
    console.error("Error fetching data:", error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to fetch data" },
      { status: 500 },
    )
  }
}
