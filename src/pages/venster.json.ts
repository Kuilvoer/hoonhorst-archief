import { alleItems } from '../lib/items';
import { vensterData } from '../lib/venster';

export async function GET() {
  return new Response(JSON.stringify(vensterData(await alleItems())), { headers: { 'Content-Type': 'application/json' } });
}
