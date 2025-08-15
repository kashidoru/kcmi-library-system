'use server'

import { prisma } from '@/lib/prisma'
import { revalidatePath } from 'next/cache'
import { BookCondition, BookStatus } from '@prisma/client'

export async function addBook(formData: FormData) {
  const isbn = formData.get('isbn') as string
  const title = formData.get('title') as string
  const subtitle = formData.get('subtitle') as string
  const author = formData.get('author') as string
  const publisher = formData.get('publisher') as string
  const year = formData.get('year') as string
  const edition = formData.get('edition') as string
  const category = formData.get('category') as string
  const ddc = formData.get('ddc') as string
  const callNumber = formData.get('callNumber') as string
  const location = formData.get('location') as string
  const pages = formData.get('pages') as string
  const condition = formData.get('condition') as string
  const copies = formData.get('copies') as string

  // Validate required fields
  if (!isbn || !title || !author || !publisher) {
    return { error: 'Missing required fields: isbn, title, author, publisher' }
  }

  try {
    // Check if ISBN already exists
    const existingBook = await prisma.book.findUnique({
      where: { isbn },
    })

    if (existingBook) {
      return { error: 'Book with this ISBN already exists' }
    }

    // Generate QR code
    const qrCode = `QR-${isbn}-${new Date().getFullYear()}`

    await prisma.book.create({
      data: {
        isbn,
        title,
        subtitle: subtitle || null,
        author,
        publisher,
        year: year || '',
        edition: edition || '',
        category: category || '',
        ddcClassification: ddc || '',
        callNumber: callNumber || '',
        shelfLocation: location || '',
        pages: parseInt(pages) || 0,
        condition: (condition || 'GOOD').toUpperCase() as BookCondition,
        availabilityStatus: 'AVAILABLE' as BookStatus,
        qrCode,
        dateAdded: new Date(),
        totalCopies: parseInt(copies) || 1,
        availableCopies: parseInt(copies) || 1,
        copies: {
          create: Array.from({ length: parseInt(copies) || 1 }, (_, i) => ({
            copyNumber: i + 1,
            condition: (condition || 'GOOD').toUpperCase() as BookCondition,
            status: 'AVAILABLE' as BookStatus,
            location: location || '',
            dateAcquired: new Date(),
            lastUpdated: new Date(),
          })),
        },
      },
    })
    
    revalidatePath('/books')
    return { success: true }
  } catch (error) {
    console.error('Failed to add book:', error)
    return { error: 'Failed to add book' }
  }
}