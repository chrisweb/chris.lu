'use client'

import type { ComponentProps } from 'react'
import { SpeedInsights as VercelSpeedInsights } from '@vercel/speed-insights/next'

type BeforeSend = NonNullable<ComponentProps<typeof VercelSpeedInsights>['beforeSend']>

// automated browsers (uptime and SEO monitors, Puppeteer, Playwright,
// Selenium) set navigator.webdriver, their vitals describe the machine of
// the bot and not the experience of real visitors, so they get dropped
// (a monitor visiting every 4 hours from all over the world made up a
// quarter of all measurements and dragged the scores down)
const ignoreAutomatedBrowsers: BeforeSend = (event) => {
    return navigator.webdriver ? null : event
}

const SpeedInsights: React.FC = () => {
    return <VercelSpeedInsights beforeSend={ignoreAutomatedBrowsers} />
}

SpeedInsights.displayName = 'SpeedInsights'

export default SpeedInsights
