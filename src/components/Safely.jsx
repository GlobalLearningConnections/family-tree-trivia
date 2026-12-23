import { Component } from 'react'

// Shows `instead` if anything inside goes wrong, so one broken scene never stops the night.
export default class Safely extends Component {
  state = { broken: false }
  static getDerivedStateFromError() { return { broken: true } }
  componentDidCatch(e) { console.error('Showing the simpler version instead', e) }
  render() { return this.state.broken ? this.props.instead : this.props.children }
}
