<#
PowerShell helper to generate PNG and ICO icons from `assets/icon.svg`.
Requires either ImageMagick (magick) or Inkscape to be installed and on PATH.

Examples:
# Using ImageMagick (recommended if available):
magick convert -background none assets/icon.svg -resize 192x192 assets/icon-192.png
magick convert -background none assets/icon.svg -resize 512x512 assets/icon-512.png
# Create .ico with multiple sizes (48,64,128)
magick convert -background none ( assets/icon.svg -resize 48x48 ) ( assets/icon.svg -resize 64x64 ) ( assets/icon.svg -resize 128x128 ) assets/icon.ico

# Using Inkscape if ImageMagick not available:
inkscape assets/icon.svg --export-type=png --export-filename=assets/icon-512.png -w 512 -h 512
inkscape assets/icon.svg --export-type=png --export-filename=assets/icon-192.png -w 192 -h 192

# Usage: run in project root (PowerShell):
# .\generate-icons.ps1
# This script won't perform conversion automatically - it contains command examples. Uncomment and run the commands below if you have ImageMagick or Inkscape installed.

# Example automatic steps (uncomment if you trust and have ImageMagick):
# magick convert -background none assets/icon.svg -resize 192x192 assets/icon-192.png
# magick convert -background none assets/icon.svg -resize 512x512 assets/icon-512.png
# magick convert -background none ( assets/icon.svg -resize 48x48 ) ( assets/icon.svg -resize 64x64 ) ( assets/icon.svg -resize 128x128 ) assets/icon.ico
# End of file
#>
