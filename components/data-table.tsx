"use client"

import { useMemo, useState } from "react"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import type { DataPoint } from "@/components/world-bank-explorer"

interface DataTableProps {
  data: DataPoint[]
  topic: string
}

export function DataTable({ data, topic }: DataTableProps) {
  const [selectedIndicator, setSelectedIndicator] = useState<string | null>(null)
  const [searchTerm, setSearchTerm] = useState("")

  const indicators = useMemo(() => {
    return Array.from(new Set(data.map((item) => item.indicator)))
  }, [data])

  const countries = useMemo(() => {
    return Array.from(new Set(data.map((item) => item.country))).sort()
  }, [data])

  const years = useMemo(() => {
    return Array.from(new Set(data.map((item) => item.year))).sort((a, b) => b - a) // Sort descending
  }, [data])

  // Initialize selectedIndicator if not set
  useMemo(() => {
    if (!selectedIndicator && indicators.length > 0) {
      setSelectedIndicator(indicators[0])
    }
  }, [selectedIndicator, indicators])

  const tableData = useMemo(() => {
    if (!selectedIndicator) return []

    // Filter data by selected indicator
    const filteredData = data.filter((item) => item.indicator === selectedIndicator)

    // Group by year and country
    const groupedData = years.map((year) => {
      const yearData: Record<string, any> = { year }

      countries.forEach((country) => {
        const countryData = filteredData.find((item) => item.country === country && item.year === year)
        yearData[country] = countryData ? countryData.value : null
      })

      return yearData
    })

    // Filter by search term if provided
    if (searchTerm) {
      const searchLower = searchTerm.toLowerCase()
      return groupedData.filter((row) => {
        // Check if year matches search
        if (row.year.toString().includes(searchLower)) return true

        // Check if any country value matches search
        for (const country of countries) {
          const value = row[country]
          if (value !== null && value.toString().includes(searchLower)) return true
        }

        return false
      })
    }

    return groupedData
  }, [data, selectedIndicator, years, countries, searchTerm])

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
        </div>
        <div className="mt-4">
          <Input
            placeholder="Search by year or value..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="max-w-sm"
          />
        </div>
      </CardHeader>
      <CardContent>
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="font-bold">Year</TableHead>
                {countries.map((country) => (
                  <TableHead key={country}>{country}</TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {tableData.map((row) => (
                <TableRow key={row.year}>
                  <TableCell className="font-medium">{row.year}</TableCell>
                  {countries.map((country) => (
                    <TableCell key={`${row.year}-${country}`}>
                      {row[country] !== null ? Number(row[country]).toLocaleString() : "-"}
                    </TableCell>
                  ))}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  )
}
