export async function POST(request: Request) {
  try {
    const payload = await request.json();
    const response = await fetch("https://jumaasaidi.vercel.app/api/book-call", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: payload.name,
        email: payload.email,
        phone: payload.phone,
        service: payload.service,
        message: payload.message
      }),
      cache: "no-store"
    });
    const data = await response.json().catch(() => ({}));
    return Response.json(data, { status: response.status });
  } catch {
    return Response.json({ error: "Imeshindikana kuwasiliana na mfumo wa production. Jaribu tena." }, { status: 502 });
  }
}
