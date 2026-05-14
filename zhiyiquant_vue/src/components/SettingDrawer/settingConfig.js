import message from 'ant-design-vue/es/message'
// import defaultSettings from '../defaultSettings';
import themeColor from './themeColor.js'
import i18n from '@/locales'

// let lessNodesAppended
const getColorList = () => {
  return [
    {
      key: i18n.t('app.setting.themecolor.green'), color: '#0F8F63'
    },
    {
      key: i18n.t('app.setting.themecolor.dust'), color: '#F5222D'
    },
    {
      key: i18n.t('app.setting.themecolor.volcano'), color: '#FA541C'
    },
    {
      key: i18n.t('app.setting.themecolor.sunset'), color: '#FAAD14'
    },
    {
      key: i18n.t('app.setting.themecolor.cyan'), color: '#008D72'
    },
    {
      key: i18n.t('app.setting.themecolor.daybreak'), color: '#B91C1C'
    },
    {
      key: i18n.t('app.setting.themecolor.geekblue'), color: '#D97706'
    },
    {
      key: i18n.t('app.setting.themecolor.purple'), color: '#6B3F16'
    }
  ]
}

const updateTheme = (newPrimaryColor, silent = false) => {
  const hideMessage = silent ? null : message.loading(i18n.t('app.setting.theme.switching'), 0)
  themeColor.changeColor(newPrimaryColor).finally(() => {
    if (hideMessage) {
      setTimeout(() => {
        hideMessage()
      }, 10)
    }
  })
}

const updateColorWeak = colorWeak => {
  // document.body.className = colorWeak ? 'colorWeak' : '';
  const app = document.body.querySelector('#app')
  colorWeak ? app.classList.add('colorWeak') : app.classList.remove('colorWeak')
}

export { updateTheme, getColorList, updateColorWeak }
