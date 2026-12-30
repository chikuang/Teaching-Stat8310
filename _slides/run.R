lines <- readLines("examples.R")
idx <- grep("^# @ ", lines)
dir.create("results", showWarnings = FALSE)
for (i in seq_along(idx)) {
  name <- sub("^# @ ", "", lines[idx[i]])
  stop_at <- if (i < length(idx)) idx[i + 1] - 1 else length(lines)
  expr <- parse(text = lines[(idx[i] + 1):stop_at])
  env <- new.env()
  output <- capture.output(for (e in expr) {
    res <- withVisible(eval(e, envir = env))
    if (res$visible) print(res$value)
  })
  if (name == "jags") {
    stopifnot(abs(mean(env$mat[, "theta"]) - 2.5) < .03)
    stopifnot(abs(mean(env$mat[, "future"]) - 2.5) < .06)
  }
  cat(name, paste(output, collapse="  "), "\n")
  writeLines(output, file.path("results",name))
}
