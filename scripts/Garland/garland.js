const FRAMES = 4
let frame = 1

export const garland = () => {
  const element = document.getElementById('garland')
  if (!element) return

  frame = (frame % FRAMES) + 1
  element.className = `garland_${frame}`
}