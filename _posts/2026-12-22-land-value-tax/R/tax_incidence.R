# Tax incidence animation for the "Why Land is Different" section.
# Shows what happens to the market price when a tax is levied on the price
# buyers pay, in two markets side by side:
#   - land: supply is perfectly inelastic (fixed at q_land)
#   - a normal good: supply slopes upward
# Demand is the same downward-sloping line in both. Sourced by land-value-tax.Rmd.
# Style follows the animated figure in the first housing-economics post.

suppressPackageStartupMessages({
  library(dplyr)
  library(tidyr)
  library(tibble)
  library(ggplot2)
  library(gganimate)
})

# ---- Model -------------------------------------------------------------------

# Demand:               P = a - b * Q
# Land supply:          Q = q_land, whatever the price
# Normal-good supply:   P = c + d * Q   (the price sellers *keep*)
# Both markets are calibrated to the same pre-tax equilibrium: Q = 40, P = $400.
tax_model <- list(a = 1000, b = 15, q_land = 40, c = 100, d = 7.5)

land_label <- "Land (fixed supply)"
normal_label <- "Normal good (sloped supply)"

# Equilibrium when a tax of rate `t` is levied on the price buyers pay.
# Sellers keep (1 - t) of that price, so the normal-good market clears where
#   (1 - t) * (a - b * Q) = c + d * Q.
# For land, Q cannot move, so buyers keep paying a - b * q_land and the whole
# tax comes out of what the owner keeps.
tax_equilibrium <- function(market, t, m = tax_model) {
  q <- if (market == land_label) {
    m$q_land
  } else {
    ((1 - t) * m$a - m$c) / ((1 - t) * m$b + m$d)
  }
  p_buyer <- m$a - m$b * q
  tibble(market = market, q = q, p_buyer = p_buyer, p_seller = (1 - t) * p_buyer)
}

# ---- Data for the animation --------------------------------------------------

# One block of rows per tax rate; `tax` is the animation state.
tax_incidence_data <- function(rates = seq(0, 0.5, by = 0.1), m = tax_model) {
  markets <- c(land_label, normal_label)
  q_grid <- seq(0, 60, by = 1)
  p0 <- m$a - m$b * m$q_land # same before-tax price in both markets
  tax_label <- function(t) scales::percent(t, accuracy = 1)

  state <- function(t) {
    eq <- bind_rows(lapply(markets, tax_equilibrium, t = t, m = m))

    lines <- bind_rows(
      crossing(market = markets, q = q_grid) |>
        mutate(series = "Demand", price = m$a - m$b * q),
      tibble(market = land_label, q = m$q_land, price = c(0, m$a), series = "Supply"),
      tibble(market = normal_label, q = q_grid, price = m$c + m$d * q_grid, series = "Supply"),
      tibble(market = normal_label, q = q_grid, price = (m$c + m$d * q_grid) / (1 - t),
             series = "Supply + tax")
    )

    # The tax wedge, split by who bears it: the part of the gap below the
    # pre-tax price falls on the seller, the part above it on the buyer.
    wedge <- bind_rows(
      eq |> transmute(market, part = "Paid by seller", xmin = 0, xmax = q, ymin = p_seller, ymax = p0),
      eq |> transmute(market, part = "Paid by buyer", xmin = 0, xmax = q, ymin = p0, ymax = p_buyer)
    )

    list(
      lines = lines |> mutate(tax = tax_label(t)),
      wedge = wedge |> mutate(tax = tax_label(t)),
      eq = eq |> mutate(tax = tax_label(t))
    )
  }

  out <- lapply(rates, state)
  bind <- function(x) {
    bind_rows(lapply(out, `[[`, x)) |>
      mutate(tax = factor(tax, levels = tax_label(rates)))
  }
  list(lines = bind("lines"), wedge = bind("wedge"), eq = bind("eq"))
}

# ---- The animation -----------------------------------------------------------

tax_incidence_anim <- function(rates = seq(0, 0.5, by = 0.1), m = tax_model) {
  d <- tax_incidence_data(rates, m)

  ggplot() +
    geom_rect(
      data = d$wedge,
      aes(xmin = xmin, xmax = xmax, ymin = ymin, ymax = ymax, fill = part,
          group = interaction(market, part)),
      alpha = 0.4
    ) +
    geom_path(
      data = d$lines,
      aes(x = q, y = price, color = series, group = interaction(market, series)),
      linewidth = 1
    ) +
    geom_segment(
      data = d$eq,
      aes(x = 0, xend = q, y = p_buyer, yend = p_buyer, group = market),
      linetype = "dashed"
    ) +
    geom_segment(
      data = d$eq,
      aes(x = 0, xend = q, y = p_seller, yend = p_seller, group = market),
      linetype = "dashed"
    ) +
    geom_point(data = d$eq, aes(x = q, y = p_buyer, group = market), size = 3) +
    geom_point(data = d$eq, aes(x = q, y = p_seller, group = market), size = 3) +
    geom_text(
      data = d$eq,
      aes(x = 1, y = p_buyer + 45, group = market,
          label = paste("Buyers pay", scales::dollar(p_buyer, accuracy = 1))),
      hjust = 0, size = 4.6
    ) +
    geom_text(
      data = d$eq,
      aes(x = 1, y = p_seller - 45, group = market,
          label = paste("Sellers keep", scales::dollar(p_seller, accuracy = 1))),
      hjust = 0, size = 4.6
    ) +
    scale_color_manual(values = c(
      "Demand" = "#F8766D", "Supply" = "#E76BF3", "Supply + tax" = "#A3A500"
    )) +
    scale_fill_manual(values = c(
      "Paid by seller" = "#00B0F6", "Paid by buyer" = "#00BF7D"
    )) +
    scale_x_continuous(breaks = c(0, 20, 40, 60)) +
    scale_y_continuous(labels = scales::dollar) +
    coord_cartesian(xlim = c(0, 60), ylim = c(0, 1000)) +
    facet_wrap(~market) +
    xlab("Quantity") +
    ylab("Price") +
    transition_states(tax, transition_length = 2, state_length = 2) +
    ease_aes("cubic-in-out") +
    labs(
      title = "Tax on the Market Price",
      subtitle = "Tax Rate: {closest_state}"
    )
}

# ---- The interactive version -------------------------------------------------

# A self-contained HTML/JS figure for the same model: play the tax rate up and
# down, drag the slider, or switch between land and a normal good. R does the
# economics (tax_equilibrium() for every whole-number tax rate, 0-50%) and
# hands the results to the drawing code in tax_incidence_widget.js, so the
# numbers here and in the animated gif above cannot drift apart.
# (A static Distill site can't run Shiny, and Observable JS needs Quarto.)
tax_incidence_widget <- function(rates = seq(0, 0.5, by = 0.01), m = tax_model,
                                 dir = here::here("_posts/2026-12-22-land-value-tax/R"),
                                 id = "tax-incidence") {
  market_eq <- function(market) {
    d <- bind_rows(lapply(rates, function(t) tax_equilibrium(market, t, m)))
    list(q = d$q, p_buyer = d$p_buyer, p_seller = d$p_seller)
  }
  payload <- jsonlite::toJSON(
    list(model = m, pct = round(rates * 100),
         land = market_eq(land_label), normal = market_eq(normal_label)),
    auto_unbox = TRUE, digits = NA
  )
  read <- function(f) paste(readLines(file.path(dir, f), warn = FALSE), collapse = "\n")

  markup <- sprintf('
<div class="tax-incidence" id="%1$s">
  <svg viewBox="0 0 760 456" role="img" aria-label="Supply and demand with a tax: a downward-sloping demand line, a supply line, and the gap a tax opens between the price buyers pay and the price sellers keep.">
    <defs><clipPath id="%1$s-clip"><rect x="80" y="104" width="440" height="288"/></clipPath></defs>
    <text data-role="title" x="80" y="38" font-size="28" fill="#1a1a1a" font-family="Helvetica Neue, Helvetica, Arial, sans-serif"></text>
    <text data-role="sub" x="80" y="72" font-size="20" fill="#1a1a1a" font-family="Helvetica Neue, Helvetica, Arial, sans-serif"></text>
    <g data-role="grid"></g>
    <g data-role="dyn" font-family="Helvetica Neue, Helvetica, Arial, sans-serif"></g>
    <rect x="80" y="104" width="440" height="288" fill="none" stroke="#333" stroke-width="1.2"/>
    <g data-role="axes" font-family="Helvetica Neue, Helvetica, Arial, sans-serif"></g>
    <g data-role="legend" font-family="Helvetica Neue, Helvetica, Arial, sans-serif"></g>
  </svg>
  <div class="ti-controls">
    <button type="button" class="ti-play" data-role="play" aria-pressed="false">Play</button>
    <div class="ti-rate">
      <label for="%1$s-rate">Tax rate</label>
      <input type="range" id="%1$s-rate" data-role="rate" min="0" max="50" step="1" value="0">
      <output data-role="rateOut" for="%1$s-rate">0%%</output>
    </div>
    <div class="ti-modes" role="radiogroup" aria-label="Kind of good">
      <label><input type="radio" name="%1$s-mode" value="land" checked><span>Land (fixed supply)</span></label>
      <label><input type="radio" name="%1$s-mode" value="normal"><span>Normal good, for contrast</span></label>
    </div>
  </div>
  <div class="ti-tiles" aria-live="polite">
    <div class="ti-tile"><span class="k">Buyers pay</span><b data-role="vBuy"></b><small data-role="dBuy"></small></div>
    <div class="ti-tile"><span class="k" data-role="kSell">Owner keeps</span><b data-role="vSell"></b><small data-role="dSell"></small></div>
    <div class="ti-tile"><span class="k">Tax collected</span><b data-role="vTax"></b><small data-role="dTax"></small></div>
    <div class="ti-tile"><span class="k">Who bears the tax</span><b data-role="vWho"></b><small data-role="dWho"></small></div>
  </div>
  <p class="ti-story" data-role="story" aria-live="polite"></p>
</div>', id)

  script <- sprintf("(function(){\nvar ROOT_ID = %s;\nvar DATA = %s;\n%s\n})();",
                    jsonlite::toJSON(id, auto_unbox = TRUE), payload, read("tax_incidence_widget.js"))

  htmltools::tagList(
    htmltools::tags$style(htmltools::HTML(read("tax_incidence_widget.css"))),
    htmltools::HTML(markup),
    htmltools::tags$script(htmltools::HTML(script))
  )
}
