-- Provide matching HTML and print keys for plots in the original notes.
-- Preserve the plots, chunk outputs, cross-reference IDs and numbered captions.
local file = assert(io.open(quarto.project.directory .. "/_slides/plot-keys.json", "r"))
local keys = quarto.json.decode(file:read("*a"))
file:close()
local print_mode = quarto.doc.is_format("pdf")
local samples = {
  line = [[\rule[.35ex]{1.45em}{1.3pt}]],
  stem = [[\rule{2pt}{1.35ex}]],
  bar = [[\rule{.92em}{1.45ex}]],
  outline = [[{\setlength{\fboxsep}{0pt}\fbox{\rule{0pt}{1.25ex}\hspace{.85em}}}]],
  dash = [[\rule[.35ex]{.6em}{1.2pt}\hspace{.24em}\rule[.35ex]{.6em}{1.2pt}]],
  dots = [[\raisebox{.25ex}{\rule{1.5pt}{1.5pt}\,\rule{1.5pt}{1.5pt}\,\rule{1.5pt}{1.5pt}}]],
  point = [[$\bullet$]], arrow = [[$\rightarrow$]]
}

local function plot_key(src)
  local id = src:gsub("%%20"," "):gsub("/figure%-pdf/","/figure-html/"):gsub("%.pdf$",".png")
  local entries = keys[id]
  if not entries then return end
  local items = {}
  for _,entry in ipairs(entries) do
    local kind,colour,label = table.unpack(entry)
    if print_mode then
      label = label:gsub("([%%#&_$])", "\\%1")
      table.insert(items, "\\mbox{\\textcolor[HTML]{"..colour.."}{"..samples[kind].."}\\enspace "..label.."}")
    else
      table.insert(items, '<span><i aria-hidden="true" class="key-'..kind..'" style="color:#'..colour..'"></i>'..label..'</span>')
    end
  end
  if print_mode then
    return pandoc.RawBlock('latex', [[\par\nopagebreak[4]\begingroup\raggedright\setlength{\parindent}{0pt}\footnotesize\sffamily\textbf{Legend}\nobreak\quad ]] ..
      table.concat(items, [[\quad\allowbreak ]]) .. [[\par\endgroup\smallskip]])
  end
  return pandoc.RawBlock('html','<div class="plot-key"><strong>Legend</strong>'..table.concat(items)..'</div>')
end

function Div(div)
  if not div.classes:includes("cell-output-display") then return end
  local key
  div:walk({Image=function(img) key = plot_key(img.src) or key end})
  if key then div.content:insert(key); return div end
end
