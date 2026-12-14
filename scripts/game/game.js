const randomBetween = (min, max) => Math.random() * (max - min) + min
const pickRandom = (array) => array[Math.floor(Math.random() * array.length)]
const clamp = (value, min, max) => Math.min(Math.max(value, min), max)

export class Game {
  selectors = {
    isGame: '[data-js-game]',
    isButtonGame: '[data-js-game-button]',
    isPointsGame: '[data-js-game-points]',
    isGameArea: '[data-js-game-area]',
    isCountdownElement: '[data-js-countdown]',
  }

  stateClasses = {
    isPlaying: 'is-playing',
  }

  // Путь считается от этого файла: scripts/game/game.js -> images/
  giftImages = [
    new URL('../../images/gift1.webp', import.meta.url).href,
    new URL('../../images/gift2.webp', import.meta.url).href,
    new URL('../../images/gift3.webp', import.meta.url).href,
  ]

  config = {
    giftCount: 12,
    giftSize: { min: 56, max: 150 },
    spawnDelay: { min: 500, max: 1000 },
    flightDuration: { min: 1000, max: 3000 },
  }

  buttonLabels = {
    restart: 'Играть снова',
    stop: 'Завершить игру',
  }

  points = 0
  isRunning = false
  isStopRequested = false

  pendingSleeps = new Set() // паузы, которые надо прервать при досрочном завершении
  activeGifts = new Set()   // летящие подарки, которые надо убрать при досрочном завершении

  constructor() {
    this.rootElement = document.querySelector(this.selectors.isGame)
    this.buttonElement = document.querySelector(this.selectors.isButtonGame)
    this.pointsElement = document.querySelector(this.selectors.isPointsGame)
    this.gameAreaElement = document.querySelector(this.selectors.isGameArea)
    this.countdownElement = document.querySelector(this.selectors.isCountdownElement)

    if (
      !this.rootElement ||
      !this.buttonElement ||
      !this.pointsElement ||
      !this.gameAreaElement ||
      !this.countdownElement
    ) {
      console.warn('Game: не найдены обязательные элементы разметки')
      return
    }

    this.preloadImages()
    this.setPoints(0)
    this.onBind()
  }

  // Пауза, которую можно прервать досрочно
  sleep(ms) {
    return new Promise((resolve) => {
      const cancel = () => {
        clearTimeout(timerId)
        this.pendingSleeps.delete(cancel)
        resolve()
      }

      const timerId = setTimeout(cancel, ms)

      this.pendingSleeps.add(cancel)
    })
  }

  // Чтобы первые подарки не появлялись пустыми, пока грузится картинка
  preloadImages() {
    this.giftImages.forEach((src) => {
      new Image().src = src
    })
  }

  setPoints(value) {
    this.points = value
    this.pointsElement.textContent = value
  }

  addPoint() {
    this.setPoints(this.points + 1)

    this.pointsElement.animate(
      [{ scale: 1 }, { scale: 1.4 }, { scale: 1 }],
      { duration: 200, easing: 'ease-out' },
    )
  }

  // Каждый раз создаётся новый элемент, поэтому CSS-анимация перезапускается сама
  showMessage(content, { duration = 2000, isBig = false, isFinal = false } = {}) {
    const text = document.createElement('span')

    text.className = 'game__countdown-text'
    text.classList.toggle('is-big', isBig)
    text.classList.toggle('is-final', isFinal)
    text.style.setProperty('--duration', `${duration}ms`)
    text.textContent = content

    this.countdownElement.replaceChildren(text)
  }

  /**
   * Запускает один подарок по диагонали:
   * снизу-слева -> вверх-вправо или снизу-справа -> вверх-влево.
   * Промис резолвится, когда подарок пойман, улетел или игра прервана.
   */
  launchGift() {
    const { width: areaWidth, height: areaHeight } = this.gameAreaElement.getBoundingClientRect()
    const { giftSize, flightDuration } = this.config

    const size = clamp(
      Math.min(areaWidth, areaHeight) * randomBetween(0.12, 0.2),
      giftSize.min,
      giftSize.max,
    )

    // X считаем для направления «слева направо», для обратного зеркалим
    const isLeftToRight = Math.random() < 0.5
    const mirror = (x) => (isLeftToRight ? x : areaWidth - size - x)

    const startX = mirror(randomBetween(-size, areaWidth * 0.2))
    const endX = mirror(randomBetween(areaWidth * 0.6, areaWidth))
    const startY = areaHeight // сразу под нижней границей
    const endY = -size // полностью над верхней границей

    const startRotate = randomBetween(-20, 20)
    const endRotate = startRotate + randomBetween(-120, 120)

    const gift = document.createElement('img')
    gift.className = 'game__gift'
    gift.src = pickRandom(this.giftImages)
    gift.alt = ''
    gift.draggable = false
    gift.style.width = `${size}px`
    gift.style.height = `${size}px`
    gift.addEventListener('error', () => {
      console.error('Не загрузилась картинка подарка:', gift.src)
    }, { once: true })
    this.gameAreaElement.append(gift)

    const flight = gift.animate(
      [
        { transform: `translate(${startX}px, ${startY}px) rotate(${startRotate}deg)` },
        { transform: `translate(${endX}px, ${endY}px) rotate(${endRotate}deg)` },
      ],
      {
        duration: randomBetween(flightDuration.min, flightDuration.max),
        easing: 'linear',
        fill: 'forwards',
      },
    )

    return new Promise((resolve) => {
      const done = () => {
        this.activeGifts.delete(abort)
        gift.remove()
        resolve()
      }

      // Досрочное завершение игры
      const abort = () => {
        flight.cancel()
        done()
      }

      this.activeGifts.add(abort)

      // Долетел до края и не пойман
      flight.addEventListener('finish', done, { once: true })

      // Поймали: замораживаем позицию и «лопаем» подарок
      gift.addEventListener('pointerdown', () => {
        flight.commitStyles()
        flight.cancel()
        gift.style.pointerEvents = 'none'

        this.addPoint()

        gift
          .animate(
            [{ opacity: 1, scale: 1 }, { opacity: 0, scale: 1.6 }],
            { duration: 250, easing: 'ease-out', fill: 'forwards' },
          )
          .addEventListener('finish', done, { once: true })
      }, { once: true })
    })
  }

  async countdownEvent() {
    const sentences = ['Готовы?', 'Тогда ловите 👾', 3, 2, 1, 'Погнали!']

    for (const [index, element] of sentences.entries()) {
      if (this.isStopRequested) break

      const isNumber = typeof element === 'number'
      const isLast = index === sentences.length - 1
      const duration = isNumber || isLast ? 1000 : 2000

      this.showMessage(element, { duration, isBig: isNumber })

      await this.sleep(duration)
    }

    this.countdownElement.replaceChildren()
  }

  async spawnGifts() {
    const { giftCount, spawnDelay } = this.config
    const flights = []

    for (let i = 0; i < giftCount; i++) {
      if (this.isStopRequested) break

      flights.push(this.launchGift())

      if (i < giftCount - 1) {
        await this.sleep(randomBetween(spawnDelay.min, spawnDelay.max))
      }
    }

    // Ждём, пока каждый подарок будет пойман, улетит или игра прервётся
    await Promise.all(flights)
  }

  async startGame() {
    if (this.isRunning) return

    this.isRunning = true
    this.isStopRequested = false
    this.rootElement.classList.add(this.stateClasses.isPlaying)
    this.buttonElement.textContent = this.buttonLabels.stop
    this.setPoints(0)
    this.gameAreaElement.replaceChildren()
    this.countdownElement.replaceChildren()

    try {
      await this.countdownEvent()

      if (!this.isStopRequested) {
        await this.spawnGifts()
      }
    } finally {
      this.endGame()
    }
  }

  // Досрочное завершение: будим все паузы и убираем летящие подарки
  stopGame() {
    if (!this.isRunning || this.isStopRequested) return

    this.isStopRequested = true

    ;[...this.pendingSleeps].forEach((cancel) => cancel())
    ;[...this.activeGifts].forEach((abort) => abort())
  }

  endGame() {
    const wasStopped = this.isStopRequested

    this.isRunning = false
    this.isStopRequested = false
    this.rootElement.classList.remove(this.stateClasses.isPlaying)
    this.buttonElement.textContent = this.buttonLabels.restart

    const title = wasStopped ? 'Игра завершена досрочно!' : 'Игра окончена!'
    const result = wasStopped
      ? `Вы поймали: ${this.points}`
      : `Вы поймали: ${this.points} из ${this.config.giftCount}`

    this.showMessage(`${title}\n${result}`, { isFinal: true })
  }

  onBind() {
    this.buttonElement.addEventListener('click', () => {
      if (this.isRunning) {
        this.stopGame()
      } else {
        this.startGame()
      }
    })
  }
}