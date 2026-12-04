/**
 * Colores de series para el tema oscuro (superficie #0E1114). Validado con el
 * validador de la skill de dataviz: 4 slots en orden fijo pasan CVD/visión normal/
 * contraste en pares adyacentes; los 3 primeros también en todos los pares.
 * Una sola serie usa el color de marca.
 */
export const SERIES_COLORS = ["#338ced", "#e76624", "#00a888", "#d28e05"] as const;
export const BRAND = "#3DDBB8";
export const GRID = "#1F252B";
export const AXIS_TEXT = "#8B949E";
export const SURFACE = "#0E1114";

/**
 * Color fijo por métrica (mismo valor que los tokens --m-* de globals.css).
 * Úsalo cuando una gráfica muestra una sola métrica conocida, para que el color
 * signifique lo mismo en la landing y en el panel. Para varias series
 * comparadas usa SERIES_COLORS (validado para daltonismo).
 */
export const METRIC_COLORS = {
  recovery: "#3ddbb8",
  sleep: "#8b7cf6",
  deep: "#5b6cff",
  light: "#6ea8ff",
  rem: "#c084fc",
  awake: "#f5b454",
  hrv: "#f778ba",
  heart: "#ff6b6b",
  activity: "#ff9f43",
  energy: "#ffd166",
} as const;
