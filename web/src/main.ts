import { mount } from 'svelte'
import '@fontsource/barlow-condensed/latin-700.css'
import '@fontsource/ibm-plex-mono/latin-500.css'
import App from './App.svelte'
import './style.css'

mount(App, { target: document.getElementById('app')! })
