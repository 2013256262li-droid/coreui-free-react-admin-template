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

const itemMatchesSearch = (item, lowerSearch) => {
  const itemText = getItemNameText(item.name).toLowerCase()
  return itemText.includes(lowerSearch)
}

const highlightText = (text, searchTerm) => {
  if (!searchTerm || !text) return text

  const lowerSearch = searchTerm.toLowerCase().trim()
  if (!lowerSearch) return text

  return (
    <span style={{ backgroundColor: 'rgba(255, 193, 7, 0.25)', borderRadius: '2px', padding: '0 2px' }}>
      {text}
    </span>
  )
}

const highlightName = (name, searchTerm) => {
  if (!searchTerm) return name

  const lowerSearch = searchTerm.toLowerCase().trim()
  if (!lowerSearch) return name

  if (typeof name === 'string') {
    return itemMatchesSearch({ name }, lowerSearch) ? highlightText(name, searchTerm) : name
  }

  if (React.isValidElement(name)) {
    if (itemMatchesSearch({ name }, lowerSearch)) {
      return React.cloneElement(name, {
        children: React.Children.map(name.props.children, (child) => {
          if (typeof child === 'string') {
            return highlightText(child, searchTerm)
          }
          return child
        }),
      })
    }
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

const setVisibleRecursive = (item, visible) => {
  if (!isNavGroup(item)) {
    return item
  }
  return {
    ...item,
    visible,
    items: item.items?.map((child) => setVisibleRecursive(child, visible)),
  }
}

const filterNavItems = (items, lowerSearch) => {
  if (!lowerSearch || !items) return items

  const filtered = []

  for (const item of items) {
    if (isNavTitle(item)) {
      filtered.push(item)
      continue
    }

    if (isNavGroup(item)) {
      const groupMatches = itemMatchesSearch(item, lowerSearch)
      const filteredChildren = filterNavItems(item.items, lowerSearch)
      const hasMatchingChildren = hasNonTitleItems(filteredChildren)

      if (groupMatches || hasMatchingChildren) {
        const itemsToUse = groupMatches
          ? item.items?.map((child) => setVisibleRecursive(child, true))
          : filteredChildren
        filtered.push({
          ...item,
          items: itemsToUse,
          visible: true,
        })
      }
      continue
    }

    if (itemMatchesSearch(item, lowerSearch)) {
      filtered.push(item)
    }
  }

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
  const lowerSearch = searchTerm?.toLowerCase().trim() || ''
  const filteredItems = lowerSearch ? filterNavItems(items, lowerSearch) : items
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
    const itemKey = getItemNameText(name) || `item-${index}`
    return (
      <Component as="div" key={itemKey}>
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
    const { component, name, icon, items, to, ...rest } = item
    const Component = component
    const groupKey = getItemNameText(name) || `group-${index}`
    return (
      <Component
        compact
        as="div"
        key={groupKey}
        toggler={navLink(name, icon)}
        {...rest}
      >
        {items?.map((item, index) =>
          isNavGroup(item) ? navGroup(item, index) : navItem(item, index, true),
        )}
      </Component>
    )
  }

  return (
    <CSidebarNav as={SimpleBar} key={lowerSearch || 'default'}>
      {hasResults ? (
        filteredItems.map((item, index) =>
          isNavGroup(item) ? navGroup(item, index) : navItem(item, index),
        )
      ) : lowerSearch ? (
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
