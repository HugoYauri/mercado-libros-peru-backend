const origenes = (process.env.CORS_ORIGINS ?? "")
  .split(",")
  .map(function(url) {
    return url.trim()
  })
  .filter(Boolean)

export const corsOptions = {
  origin: origenes.length > 0 ? origenes : true, // permite cualquier origen local en desarrollo si no está especificado
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"]
}
