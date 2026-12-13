export class Timer {
  UNITS = {
    days: ['день', 'дня', 'дней'],
    hours: ['час', 'часа', 'часов'],
    minutes: ['минута', 'минуты', 'минут'],
    seconds: ['секунда', 'секунды', 'секунд'],
  }

  STEPS = { days: 86400, hours: 3600, minutes: 60, seconds: 1 }

  plural = (n, [one, few, many]) => {
    const mod10 = n % 10
    const mod100 = n % 100
    if (mod10 === 1 && mod100 !== 11) return one
    if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return few
    return many
  }

  constructor() {
    // 1 января следующего года по местному времени
    this.target = new Date(new Date().getFullYear() + 1, 0, 1)

    this.items = Object.keys(this.STEPS).map((unit) => ({
      unit,
      valueElement: document.querySelector(`[data-js-timer-value="${unit}"]`),
      labelElement: document.querySelector(`[data-js-timer-label="${unit}"]`),
    }))

    this.tick()
    setInterval(() => this.tick(), 1000)
  }

  tick() {
    let difference = Math.max(0, Math.floor((this.target - Date.now()) / 1000))

    for (const { unit, valueElement, labelElement } of this.items) {
      const step = this.STEPS[unit]
      const value = Math.floor(difference / step)
      difference %= step

      valueElement.textContent = value
      labelElement.textContent = this.plural(value, this.UNITS[unit])
    }
  }
}