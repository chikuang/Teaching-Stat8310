# Two conceptual figures shared by the HTML and PDF notes.
library(ggplot2)
dir.create("../fig/MC",recursive=TRUE,showWarnings=FALSE)
write_diagram <- function(name,plot,width,height){
  ggsave(paste0("../fig/MC/",name,".png"),plot,device=ragg::agg_png,
         width=width,height=height,units="in",dpi=175,bg="white")
}
blue <- "#0039A6"; teal <- "#007366"; rust <- "#AC401D"; ink <- "#163859"
# Nest each disk entirely inside its parent. Size carries no numerical meaning.
circle <- function(radius,centre,method){
  t <- seq(0,2*pi,length.out=361)
  data.frame(x=radius*cos(t), y=centre+radius*sin(t), method=method)
}
methods <- c("Monte Carlo","Markov chain Monte Carlo","Gibbs sampler")
disks <- rbind(circle(1,0,methods[1]),circle(.775,-.19,methods[2]),
               circle(.47,-.43,methods[3]))
disks$method <- factor(disks$method,levels=methods)
nested <- ggplot(disks,aes(x,y)) +
  geom_polygon(aes(fill=method),colour="white",linewidth=1.15) +
  annotate("text",x=0,y=c(.75,.34,-.43),
           label=c("Monte Carlo\n(MC)","Markov chain\nMonte Carlo (MCMC)","Gibbs\nsampler"),
           colour="white",fontface="bold",size=5.7,lineheight=1) +
  scale_fill_manual(values=c(teal,blue,rust),name=NULL) +
  labs(caption="Each inner circle is a special case of the method surrounding it.") +
  coord_fixed(xlim=c(-1.02,1.02),ylim=c(-1.02,1.02),expand=FALSE) + theme_void() +
  theme(legend.position="top",legend.text=element_text(size=13,colour=ink),
        plot.caption=element_text(size=13,colour=ink,hjust=.5,margin=margin(t=9)),
        plot.margin=margin(8,10,10,10))
write_diagram("mc_mcmc_gs",nested,8.4,6.7)

# Show which quantities determine the posterior and which approximate it.
blocks <- data.frame(
  x=c(1.55,1.55,1.55,5,8.38,8.38),
  y=c(4.7,2.95,1.2,2.95,4.05,1.85),
  w=c(1.43,1.43,1.43,1.24,1.50,1.50),
  h=c(.7,.7,.7,.91,.8,.8),
  label=c("Model","Prior","Data","Posterior","Posterior draws","Posterior summaries"),
  detail=c("Likelihood of the data","Beliefs before data","Observed values",
           "Updated beliefs","Monte Carlo or MCMC","Means and intervals"),
  group=c(rep("Model inputs",3),"Inference",rep("Computation",2)))
arrows <- data.frame(x=c(3,3,3,6.27,8.38),y=c(4.7,2.95,1.2,2.95,3.21),
                     end=c(3.71,3.71,3.71,6.83,8.38),to=c(3.57,2.95,2.33,4.05,2.71))
workflow <- ggplot(blocks,aes(x,y)) +
  geom_rect(aes(xmin=x-w,xmax=x+w,ymin=y-h,ymax=y+h,fill=group)) +
  geom_text(aes(y=y+.18,label=label),fontface="bold",colour="white",size=4.7) +
  geom_text(aes(y=y-.2,label=detail),colour="white",size=4.1) +
  geom_segment(data=arrows,aes(xend=end,yend=to),arrow=grid::arrow(length=grid::unit(7,"pt"),type="closed"),
               colour=ink,linewidth=.75) +
  scale_fill_manual(name=NULL,breaks=c("Model inputs","Inference","Computation"),
                    values=c("Model inputs"=blue,"Inference"=teal,"Computation"=rust)) +
  coord_cartesian(xlim=c(0,10),ylim=c(.4,5.55),expand=FALSE) + theme_void() +
  labs(caption="Arrows show how observations and modelling choices lead to numerical summaries.") +
  theme(legend.position="top",legend.text=element_text(size=13,colour=ink),
        plot.caption=element_text(size=13,hjust=.5,colour=ink),
        plot.margin=margin(8,10,12,10))
write_diagram("flowchart",workflow,10.1,5.9)
