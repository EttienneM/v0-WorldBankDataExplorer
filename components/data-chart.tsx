"use client"

import { useMemo, useState, useRef } from "react"
import { Line, LineChart, XAxis, YAxis, CartesianGrid, Legend, ResponsiveContainer } from "recharts"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart"
import { Button } from "@/components/ui/button"
import { Download, Loader2 } from "lucide-react"
import type { DataPoint } from "@/components/world-bank-explorer"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"

interface DataChartProps {
  data: DataPoint[]
  topic: string
}

export function DataChart({ data, topic }: DataChartProps) {
  const [selectedIndicator, setSelectedIndicator] = useState<string | null>(null)
  const [exporting, setExporting] = useState(false)
  const chartRef = useRef<HTMLDivElement>(null)

  const indicators = useMemo(() => {
    return Array.from(new Set(data.map((item) => item.indicator)))
  }, [data])

  const countries = useMemo(() => {
    return Array.from(new Set(data.map((item) => item.country)))
  }, [data])

  const years = useMemo(() => {
    return Array.from(new Set(data.map((item) => item.year))).sort((a, b) => a - b)
  }, [data])

  const chartData = useMemo(() => {
    if (!selectedIndicator && indicators.length > 0) {
      setSelectedIndicator(indicators[0])
    }

    if (!selectedIndicator || data.length === 0) return []

    console.log("Preparing chart data for indicator:", selectedIndicator)
    console.log("Available years:", years)
    console.log("Available countries:", countries)

    const filteredData = data.filter((item) => item.indicator === selectedIndicator)
    console.log(`Filtered data points for ${selectedIndicator}:`, filteredData.length)

    // Group by year
    const groupedByYear = years.map((year) => {
      const yearData: Record<string, any> = { year }

      // Add data for each country
      countries.forEach((country) => {
        const countryData = filteredData.find((item) => item.country === country && item.year === year)
        yearData[country] = countryData ? countryData.value : null
      })

      return yearData
    })

    console.log("Prepared chart data:", groupedByYear)
    return groupedByYear
  }, [data, selectedIndicator, countries, years, indicators])

  // Create a config object for the chart with better colors
  const chartConfig = useMemo(() => {
    const config: Record<string, any> = {}

    // Define a fixed color palette with distinct colors (no white)
    const colorPalette = [
      "#2563eb", // blue-600
      "#dc2626", // red-600
      "#16a34a", // green-600
      "#9333ea", // purple-600
      "#ea580c", // orange-600
      "#0891b2", // cyan-600
      "#4f46e5", // indigo-600
      "#db2777", // pink-600
      "#65a30d", // lime-600
      "#0d9488", // teal-600
      "#b45309", // amber-600
      "#7c3aed", // violet-600
    ]

    // Add a color for each country
    countries.forEach((country, index) => {
      const colorIndex = index % colorPalette.length
      config[country] = {
        label: country,
        color: colorPalette[colorIndex],
      }
    })

    return config
  }, [countries])

  const exportChart = async () => {
    if (!chartRef.current) return

    setExporting(true)

    try {
      // Dynamically import html2canvas to avoid SSR issues
      const html2canvas = (await import("html2canvas")).default

      // Create a canvas from the chart element
      const canvas = await html2canvas(chartRef.current, {
        scale: 2, // Higher resolution
        backgroundColor: "#ffffff",
        logging: false,
      })

      // Convert canvas to blob
      canvas.toBlob(
        (blob) => {
          if (!blob) {
            console.error("Failed to create blob from canvas")
            setExporting(false)
            return
          }

          // Create download link
          const url = URL.createObjectURL(blob)
          const link = document.createElement("a")
          link.href = url
          link.download = `${topic}-${selectedIndicator}-chart.jpg`
          document.body.appendChild(link)
          link.click()
          document.body.removeChild(link)
          URL.revokeObjectURL(url)
          setExporting(false)
        },
        "image/jpeg",
        0.9,
      )
    } catch (error) {
      console.error("Error exporting chart:", error)
      setExporting(false)
    }
  }

  if (data.length === 0) {
    return <div className="text-center py-8">No data available</div>
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <CardTitle>{topic}</CardTitle>
            <CardDescription>
              {selectedIndicator || (indicators.length > 0 ? indicators[0] : "No indicator selected")}
            </CardDescription>
          </div>
          <div className="flex flex-col md:flex-row gap-2">
            <Select value={selectedIndicator || ""} onValueChange={setSelectedIndicator}>
              <SelectTrigger className="w-full md:w-[300px]">
                <SelectValue placeholder="Select an indicator" />
              </SelectTrigger>
              <SelectContent>
                {indicators.map((indicator) => (
                  <SelectItem key={indicator} value={indicator}>
                    {indicator}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button variant="outline" onClick={exportChart} disabled={exporting}>
              {exporting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Exporting...
                </>
              ) : (
                <>
                  <Download className="mr-2 h-4 w-4" />
                  Export JPG
                </>
              )}
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="h-[500px] w-full" ref={chartRef}>
          <ChartContainer config={chartConfig} className="h-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData} margin={{ top: 20, right: 30, left: 20, bottom: 50 }}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="year" angle={-45} textAnchor="end" height={70} tickMargin={20} />
                <YAxis />
                <ChartTooltip content={<ChartTooltipContent />} />
                <Legend />
                {countries.map((country, index) => {
                  const colorIndex = index % 12
                  const colorPalette = [
                    "#2563eb", // blue-600
                    "#dc2626", // red-600
                    "#16a34a", // green-600
                    "#9333ea", // purple-600
                    "#ea580c", // orange-600
                    "#0891b2", // cyan-600
                    "#4f46e5", // indigo-600
                    "#db2777", // pink-600
                    "#65a30d", // lime-600
                    "#0d9488", // teal-600
                    "#b45309", // amber-600
                    "#7c3aed", // violet-600
                  ]
                  return (
                    <Line
                      key={country}
                      type="monotone"
                      dataKey={country}
                      stroke={colorPalette[colorIndex]}
                      name={country}
                      connectNulls
                      strokeWidth={2}
                    />
                  )
                })}
              </LineChart>
            </ResponsiveContainer>
          </ChartContainer>
        </div>
      </CardContent>
    </Card>
  )
}
