export class Snowflakes {
  selectors = {
    isButtonSnowfall: '[data-js-snowfall-button]',
    isModeButtonSnowfall: '[data-js-snowfall-button-mode]',
    isSnowfallContainer: '[data-js-snowfall]',
  }

  stateModes = {
    off: 0,
    low: 40,
    medium: 100,
    large: 200,
  }

  STORAGE_KEY_SNOWFALL = 'snowfall-mode'

  currentMode = 'off'

  constructor() {
    this.container = document.querySelector(this.selectors.isSnowfallContainer)
    this.toggleButton = document.querySelector(this.selectors.isButtonSnowfall)
    this.modeButtons = document.querySelectorAll(this.selectors.isModeButtonSnowfall)
    this.menu = document.querySelector('.modal__button-container')

    this.onBind()
    this.setMode(this.getSavedMode())
  }

  getSavedMode() {
    try {
      return localStorage.getItem(this.STORAGE_KEY_SNOWFALL)
    } catch {
      return null
    }
  }

  saveMode(mode) {
    try {
      localStorage.setItem(this.STORAGE_KEY_SNOWFALL, mode)
    } catch {}
  }

  createSnowflakes(count) {
    const snowflakes = Array.from({ length: count }, () => {
      const snowflake = document.createElement('div')
      const fallDuration = Math.random() * 10 + 10

      snowflake.className = 'snowflake'
      snowflake.style.left = `${Math.random() * 100}%`
      snowflake.style.setProperty('--size-snowflake', `${Math.random() * 5 + 4}px`)
      snowflake.style.setProperty('--duration-fall', `${fallDuration}s`)
      snowflake.style.setProperty('--duration-sway', `${Math.random() * 2 + 2}s`)
      // случайная фаза внутри собственного цикла: снег сразу равномерный
      snowflake.style.setProperty('--delay', `${-Math.random() * fallDuration}s`)

      return snowflake
    })

    this.container.replaceChildren(...snowflakes)
  }

  updateActiveState(mode) {
    this.modeButtons.forEach((button) => {
      button.classList.toggle('is-active', button.dataset.jsSnowfallButtonMode === mode)
    })

    this.toggleButton.classList.toggle('is-active', mode !== 'off')
  }

  setMode(mode) {
    if (!Object.hasOwn(this.stateModes, mode) || mode === this.currentMode) return

    this.currentMode = mode
    this.createSnowflakes(this.stateModes[mode])
    this.updateActiveState(mode)
    this.saveMode(mode)
  }

  onBind() {
    document.addEventListener('click', (event) => {
      if (!event.target.closest('.modal__button-container')) {
        this.menu.classList.remove('is-open')
        return
      }

      const modeButton = event.target.closest(this.selectors.isModeButtonSnowfall)

      if (modeButton) {
        this.setMode(modeButton.dataset.jsSnowfallButtonMode)
      }

      this.menu.classList.toggle('is-open')
    })

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') {
        this.menu.classList.remove('is-open')
      }
    })
  }
}