import React from 'react'
import { NavLink } from 'react-router-dom'
import PropTypes from 'prop-types'

import SimpleBar from 'simplebar-react'
import 'simplebar-react/dist/simplebar.min.css'

import { CBadge, CNavLink, CSidebarNav } from '@coreui/react'

const getItemNameText = (name) => {
  if (typeof name === 'string') {
    return name
  }
  if (React.isValidElement(name)) {
    let text = ''
    React.Children.forEach(name.props.children, (child) => {
      if (typeof child === 'string') {
        text += child
      }
    })
    return text
  }
  return ''
}

const highlightText = (text, searchTerm) => {
  if (!searchTerm || !text) return text

  const lowerText = text.toLowerCase()
  const lowerSearch = searchTerm.toLowerCase().trim()

  if (!lowerSearch) return text

  const parts = []
  let lastIndex = 0

  let index = lowerText.indexOf(lowerSearch)
  while (index !== -1) {
    if (index > lastIndex) {
      parts.push(text.slice(lastIndex, index))
    }
    parts.push(
      <span
        key={`${index}-${lastIndex}`}
        style={{
          backgroundColor: 'rgba(255, 193, 7, 0.3)',
          color: 'inherit',
          padding: '0 2px',
          borderRadius: '2px',
        }}
      >
        {text.slice(index, index + lowerSearch.length)}
      </span>,
    )
    lastIndex = index + lowerSearch.length
    index = lowerText.indexOf(lowerSearch, lastIndex)
  }

  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex))
  }

  return parts.length > 0 ? <>{parts}</> : text
}

const highlightName = (name, searchTerm) => {
  if (!searchTerm) return name

  if (typeof name === 'string') {
    return highlightText(name, searchTerm)
  }

  if (React.isValidElement(name)) {
    return React.cloneElement(name, {
      children: React.Children.map(name.props.children, (child) => {
        if (typeof child === 'string') {
          return highlightText(child, searchTerm)
        }
        return child
      }),
    })
  }

  return name
}

const isNavTitle = (item) => {
  return item.items === undefined && item.to === undefined && item.href === undefined
}

const isNavGroup = (item) => {
  return item.items !== undefined
}

const hasNonTitleItems = (items) => {
  if (!items || items.length === 0) return false
  return items.some((item) => !isNavTitle(item))
}

const filterNavItems = (items, searchTerm) => {
  if (!searchTerm || !items) return items

  const lowerSearch = searchTerm.toLowerCase().trim()

  if (!lowerSearch) return items

  const filtered = items
    .map((item) => {
      const itemText = getItemNameText(item.name).toLowerCase()

      if (isNavTitle(item)) {
        return item
      }

      if (isNavGroup(item)) {
        const filteredChildren = filterNavItems(item.items, searchTerm)
        if (itemText.includes(lowerSearch) || hasNonTitleItems(filteredChildren)) {
          return {
            ...item,
            items: filteredChildren,
            _autoExpanded: true,
          }
        }
        return null
      }

      if (itemText.includes(lowerSearch)) {
        return item
      }

      return null
    })
    .filter(Boolean)

  const result = []
  for (let i = 0; i < filtered.length; i++) {
    const item = filtered[i]
    if (isNavTitle(item)) {
      const nextItem = filtered[i + 1]
      if (nextItem && !isNavTitle(nextItem)) {
        result.push(item)
      }
    } else {
      result.push(item)
    }
  }

  return result
}

export const AppSidebarNav = ({ items, searchTerm }) => {
  const filteredItems = filterNavItems(items, searchTerm)
  const hasResults = hasNonTitleItems(filteredItems)

  const navLink = (name, icon, badge, indent = false) => {
    const highlightedName = highlightName(name, searchTerm)
    return (
      <>
        {icon
          ? icon
          : indent && (
              <span className="nav-icon">
                <span className="nav-icon-bullet"></span>
              </span>
            )}
        {highlightedName && highlightedName}
        {badge && (
          <CBadge color={badge.color} className="ms-auto" size="sm">
            {badge.text}
          </CBadge>
        )}
      </>
    )
  }

  const navItem = (item, index, indent = false) => {
    const { component, name, badge, icon, ...rest } = item
    const Component = component
    return (
      <Component as="div" key={index}>
        {rest.to || rest.href ? (
          <CNavLink
            {...(rest.to && { as: NavLink })}
            {...(rest.href && { target: '_blank', rel: 'noopener noreferrer' })}
            {...rest}
          >
            {navLink(name, icon, badge, indent)}
          </CNavLink>
        ) : (
          navLink(name, icon, badge, indent)
        )}
      </Component>
    )
  }

  const navGroup = (item, index) => {
    const { component, name, icon, items, to, _autoExpanded, ...rest } = item
    const Component = component
    return (
      <Component
        compact
        as="div"
        key={index}
        toggler={navLink(name, icon)}
        visible={_autoExpanded}
        {...rest}
      >
        {items?.map((item, index) =>
          isNavGroup(item) ? navGroup(item, index) : navItem(item, index, true),
        )}
      </Component>
    )
  }

  return (
    <CSidebarNav as={SimpleBar}>
      {hasResults ? (
        filteredItems.map((item, index) =>
          isNavGroup(item) ? navGroup(item, index) : navItem(item, index),
        )
      ) : searchTerm && searchTerm.trim() ? (
        <div className="p-4 text-center text-muted">
          <div className="mb-2">
            <svg
              width="48"
              height="48"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="mx-auto opacity-50"
            >
              <circle cx="11" cy="11" r="8"></circle>
              <path d="m21 21-4.35-4.35"></path>
            </svg>
          </div>
          <div className="small">No matching menu items</div>
        </div>
      ) : null}
    </CSidebarNav>
  )
}

AppSidebarNav.propTypes = {
  items: PropTypes.arrayOf(PropTypes.any).isRequired,
  searchTerm: PropTypes.string,
}

AppSidebarNav.defaultProps = {
  searchTerm: '',
}
