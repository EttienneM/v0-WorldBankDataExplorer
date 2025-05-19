"use client"

import { useMemo, useState, useRef } from "react"
import {
  Area,
  AreaChart,
  XAxis,
  YAxis,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  Line,
  LineChart,
  Bar,
  BarChart,
  PieChart,
  Pie,
  Cell,
  Sector,
} from "recharts"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Download, Loader2 } from "lucide-react"
import { toast } from "@/hooks/use-toast"
import type { DataPoint } from "@/components/world-bank-explorer"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"

interface DataChartProps {
  data: DataPoint[]
  topic: string
}

type ChartType = "area" | "line" | "bar" | "stackedBar" | "pie"

export function DataChart({ data, topic }: DataChartProps) {
  const [selectedIndicator, setSelectedIndicator] = useState<string | null>(null)
  const [chartType, setChartType] = useState<ChartType>("area")
  const [exporting, setExporting] = useState(false)
  const [activePieIndex, setActivePieIndex] = useState(0)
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

  // For pie chart, we need the most recent year with complete data
  const mostRecentCompleteYear = useMemo(() => {
    if (!selectedIndicator) return null

    // Start from the most recent year and go backwards
    const sortedYears = [...years].sort((a, b) => b - a)

    for (const year of sortedYears) {
      // Check if we have data for all countries in this year
      const yearData = data.filter((item) => item.indicator === selectedIndicator && item.year === year)

      if (yearData.length === countries.length) {
        return year
      }
    }

    // If no complete year found, return the most recent year
    return sortedYears[0]
  }, [data, selectedIndicator, countries, years])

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

  // Prepare pie chart data
  const pieChartData = useMemo(() => {
    if (!selectedIndicator || !mostRecentCompleteYear) return []

    const yearData = data.filter((item) => item.indicator === selectedIndicator && item.year === mostRecentCompleteYear)

    return yearData.map((item) => ({
      name: item.country,
      value: item.value,
    }))
  }, [data, selectedIndicator, mostRecentCompleteYear])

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

  // Alternative export method using SVG serialization
  const exportChart = async () => {
    if (!chartRef.current) return

    setExporting(true)

    try {
      // Find the SVG element inside the chart container
      const svgElement = chartRef.current.querySelector("svg")

      if (!svgElement) {
        throw new Error("SVG element not found in chart")
      }

      // Create a canvas element
      const canvas = document.createElement("canvas")
      const ctx = canvas.getContext("2d")

      if (!ctx) {
        throw new Error("Could not create canvas context")
      }

      // Set canvas dimensions to match SVG
      const svgRect = svgElement.getBoundingClientRect()
      canvas.width = svgRect.width * 2 // Higher resolution
      canvas.height = svgRect.height * 2 // Higher resolution
      ctx.scale(2, 2) // Scale for higher resolution

      // Set white background
      ctx.fillStyle = "#ffffff"
      ctx.fillRect(0, 0, canvas.width, canvas.height)

      // Convert SVG to data URL
      const svgData = new XMLSerializer().serializeToString(svgElement)
      const svgBlob = new Blob([svgData], { type: "image/svg+xml;charset=utf-8" })
      const url = URL.createObjectURL(svgBlob)

      // Create image from SVG
      const img = new Image()
      img.crossOrigin = "anonymous"

      img.onload = () => {
        // Draw image to canvas
        ctx.drawImage(img, 0, 0, svgRect.width, svgRect.height)
        URL.revokeObjectURL(url)

        // Convert canvas to data URL and trigger download
        try {
          const imgData = canvas.toDataURL("image/jpeg", 0.9)
          const link = document.createElement("a")
          link.href = imgData
          link.download = `${topic}-${selectedIndicator}-chart.jpg`
          document.body.appendChild(link)
          link.click()
          document.body.removeChild(link)
          setExporting(false)
          toast({
            title: "Chart exported successfully",
            description: "The chart has been saved as a JPG file.",
          })
        } catch (err) {
          console.error("Error exporting canvas:", err)
          toast({
            title: "Export failed",
            description: "Could not export the chart. Try again or use a screenshot instead.",
            variant: "destructive",
          })
          setExporting(false)
        }
      }

      img.onerror = (err) => {
        console.error("Error loading SVG image:", err)
        URL.revokeObjectURL(url)
        toast({
          title: "Export failed",
          description: "Could not export the chart. Try again or use a screenshot instead.",
          variant: "destructive",
        })
        setExporting(false)
      }

      img.src = url
    } catch (error) {
      console.error("Error exporting chart:", error)
      toast({
        title: "Export failed",
        description: "Could not export the chart. Try again or use a screenshot instead.",
        variant: "destructive",
      })
      setExporting(false)
    }
  }

  if (data.length === 0) {
    return <div className="text-center py-8">No data available</div>
  }

  // Define color palette outside of the render function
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

  // Custom tooltip formatter
  const tooltipFormatter = (value: any, name: string) => {
    if (value === null || value === undefined) return ["-", name]
    return [value.toLocaleString(), name]
  }

  // Active shape for pie chart
  const renderActiveShape = (props: any) => {
    const RADIAN = Math.PI / 180
    const { cx, cy, midAngle, innerRadius, outerRadius, startAngle, endAngle, fill, payload, percent, value } = props
    const sin = Math.sin(-RADIAN * midAngle)
    const cos = Math.cos(-RADIAN * midAngle)
    const sx = cx + (outerRadius + 10) * cos
    const sy = cy + (outerRadius + 10) * sin
    const mx = cx + (outerRadius + 30) * cos
    const my = cy + (outerRadius + 30) * sin
    const ex = mx + (cos >= 0 ? 1 : -1) * 22
    const ey = my
    const textAnchor = cos >= 0 ? "start" : "end"

    return (
      <g>
        <text x={cx} y={cy} dy={8} textAnchor="middle" fill={fill}>
          {payload.name}
        </text>
        <Sector
          cx={cx}
          cy={cy}
          innerRadius={innerRadius}
          outerRadius={outerRadius}
          startAngle={startAngle}
          endAngle={endAngle}
          fill={fill}
        />
        <Sector
          cx={cx}
          cy={cy}
          startAngle={startAngle}
          endAngle={endAngle}
          innerRadius={outerRadius + 6}
          outerRadius={outerRadius + 10}
          fill={fill}
        />
        <path d={`M${sx},${sy}L${mx},${my}L${ex},${ey}`} stroke={fill} fill="none" />
        <circle cx={ex} cy={ey} r={2} fill={fill} stroke="none" />
        <text
          x={ex + (cos >= 0 ? 1 : -1) * 12}
          y={ey}
          textAnchor={textAnchor}
          fill="#333"
        >{`${value.toLocaleString()}`}</text>
        <text x={ex + (cos >= 0 ? 1 : -1) * 12} y={ey} dy={18} textAnchor={textAnchor} fill="#999">
          {`(${(percent * 100).toFixed(2)}%)`}
        </text>
      </g>
    )
  }

  // Render the appropriate chart based on the selected chart type
  const renderChart = () => {
    switch (chartType) {
      case "area":
        return (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData} margin={{ top: 20, right: 30, left: 20, bottom: 50 }}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="year" angle={-45} textAnchor="end" height={70} tickMargin={20} />
              <YAxis />
              <Tooltip
                formatter={tooltipFormatter}
                labelFormatter={(label) => `Year: ${label}`}
                contentStyle={{
                  backgroundColor: "rgba(255, 255, 255, 0.9)",
                  border: "1px solid #ccc",
                  borderRadius: "4px",
                  padding: "10px",
                }}
              />
              <Legend />
              {countries.map((country, index) => {
                const colorIndex = index % colorPalette.length
                const color = colorPalette[colorIndex]
                return (
                  <Area
                    key={country}
                    type="monotone"
                    dataKey={country}
                    stroke={color}
                    fill={color}
                    fillOpacity={0.3}
                    name={country}
                    connectNulls
                    strokeWidth={2}
                    dot={false}
                    activeDot={{ r: 6, strokeWidth: 0 }}
                  />
                )
              })}
            </AreaChart>
          </ResponsiveContainer>
        )

      case "line":
        return (
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData} margin={{ top: 20, right: 30, left: 20, bottom: 50 }}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="year" angle={-45} textAnchor="end" height={70} tickMargin={20} />
              <YAxis />
              <Tooltip
                formatter={tooltipFormatter}
                labelFormatter={(label) => `Year: ${label}`}
                contentStyle={{
                  backgroundColor: "rgba(255, 255, 255, 0.9)",
                  border: "1px solid #ccc",
                  borderRadius: "4px",
                  padding: "10px",
                }}
              />
              <Legend />
              {countries.map((country, index) => {
                const colorIndex = index % colorPalette.length
                const color = colorPalette[colorIndex]
                return (
                  <Line
                    key={country}
                    type="monotone"
                    dataKey={country}
                    stroke={color}
                    name={country}
                    connectNulls
                    strokeWidth={2}
                    dot={{ r: 3 }}
                    activeDot={{ r: 6, strokeWidth: 0 }}
                  />
                )
              })}
            </LineChart>
          </ResponsiveContainer>
        )

      case "bar":
        return (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 20, right: 30, left: 20, bottom: 50 }}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="year" angle={-45} textAnchor="end" height={70} tickMargin={20} />
              <YAxis />
              <Tooltip
                formatter={tooltipFormatter}
                labelFormatter={(label) => `Year: ${label}`}
                contentStyle={{
                  backgroundColor: "rgba(255, 255, 255, 0.9)",
                  border: "1px solid #ccc",
                  borderRadius: "4px",
                  padding: "10px",
                }}
              />
              <Legend />
              {countries.map((country, index) => {
                const colorIndex = index % colorPalette.length
                const color = colorPalette[colorIndex]
                return <Bar key={country} dataKey={country} fill={color} name={country} radius={[4, 4, 0, 0]} />
              })}
            </BarChart>
          </ResponsiveContainer>
        )

      case "stackedBar":
        return (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 20, right: 30, left: 20, bottom: 50 }}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="year" angle={-45} textAnchor="end" height={70} tickMargin={20} />
              <YAxis />
              <Tooltip
                formatter={tooltipFormatter}
                labelFormatter={(label) => `Year: ${label}`}
                contentStyle={{
                  backgroundColor: "rgba(255, 255, 255, 0.9)",
                  border: "1px solid #ccc",
                  borderRadius: "4px",
                  padding: "10px",
                }}
              />
              <Legend />
              {countries.map((country, index) => {
                const colorIndex = index % colorPalette.length
                const color = colorPalette[colorIndex]
                return <Bar key={country} dataKey={country} stackId="a" fill={color} name={country} />
              })}
            </BarChart>
          </ResponsiveContainer>
        )

      case "pie":
        return (
          <div className="flex flex-col items-center">
            {mostRecentCompleteYear && (
              <div className="mb-4 text-center">
                <h3 className="text-lg font-medium">Data for year {mostRecentCompleteYear}</h3>
                <p className="text-sm text-muted-foreground">Showing distribution across countries</p>
              </div>
            )}
            <ResponsiveContainer width="100%" height={400}>
              <PieChart>
                <Pie
                  activeIndex={activePieIndex}
                  activeShape={renderActiveShape}
                  data={pieChartData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={120}
                  fill="#8884d8"
                  dataKey="value"
                  onMouseEnter={(_, index) => setActivePieIndex(index)}
                >
                  {pieChartData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={colorPalette[index % colorPalette.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(value) => value.toLocaleString()} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        )

      default:
        return null
    }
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

            <Select value={chartType} onValueChange={(value) => setChartType(value as ChartType)}>
              <SelectTrigger className="w-full md:w-[180px]">
                <SelectValue placeholder="Chart Type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="area">Area Chart</SelectItem>
                <SelectItem value="line">Line Chart</SelectItem>
                <SelectItem value="bar">Bar Chart</SelectItem>
                <SelectItem value="stackedBar">Stacked Bar</SelectItem>
                <SelectItem value="pie">Pie Chart</SelectItem>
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
          {renderChart()}
        </div>
      </CardContent>
    </Card>
  )
}
