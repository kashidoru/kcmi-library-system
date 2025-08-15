import { BookInventory } from "@/components/modules/book-inventory";

export const dynamic = "force-dynamic";

export default async function BooksPage() {
  return (
    <div className="min-h-screen bg-gray-50">
      <BookInventory />
    </div>
  );
}
