import proovixLogoLight from "../assets/proovix-logo-light.png";
import proovixLogoDark from "../assets/proovix-logo.png";
import { isDarkTheme } from "../config/theme.js";

/**
 * Theme-aware Proovix logo.
 * Light themes -> dark-text logo
 * Dark themes  -> white-text logo
 */
export default function ProovixLogo({
  alt = "Proovix",
  className = "",
  themeName,
  ...props
}) {
  return (
    <img
      src={isDarkTheme(themeName) ? proovixLogoDark : proovixLogoLight}
      alt={alt}
      className={className}
      {...props}
    />
  );
}
